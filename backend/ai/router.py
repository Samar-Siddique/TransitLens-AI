
import logging

from datetime import date
from time import perf_counter
from typing import Any
from urllib.error import HTTPError, URLError

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from .provider import classify
from .journey import plan
from .live_service import get_live_snapshot

from ..routers.passengers import boardings
from ..routers.analytics import modes, filters
from ..services.analytics import Filters


# Configuration

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/assistant",
    tags=["assistant"],
)

MODES = {
    "Bus",
    "Tram",
    "Train",
    "Metro",
    "Ferry",
}

PASSENGER_PERIODS = {
    "annual": "full-year",
    "jan-sep": "January–September",
}

MAX_MESSAGE_LENGTH = 4000


# Request schema

class ChatRequest(BaseModel):
    messages: list[dict[str, str]] = Field(
        min_length=1,
        max_length=20,
    )

    live: list[dict[str, Any]] | None = None


# Utility functions

def normalize_mode(mode: Any) -> str | None:
    """Return a supported transport mode."""

    if not isinstance(mode, str):
        return None

    return next(
        (
            item
            for item in MODES
            if item.lower() == mode.strip().lower()
        ),
        None,
    )


def format_number(value: int | float) -> str:
    """Format assistant statistics with readable magnitudes."""

    magnitude = abs(value)

    for threshold, unit in (
        (1_000_000_000, "billion"),
        (1_000_000, "million"),
        (1_000, "thousand"),
    ):
        if magnitude >= threshold:
            compact = f"{value / threshold:.1f}".rstrip("0").rstrip(".")
            return f"{compact} {unit}"

    return f"{value:,}"


def format_years(years: list[int]) -> str:
    return ", ".join(str(year) for year in years)


def create_chart(
    title: str,
    labels: list[str],
    values: list[int | float],
) -> dict[str, Any]:

    return {
        "title": title,
        "labels": labels,
        "values": values,
    }


def create_dashboard_action(
    section: str,
    dashboard_filters: dict[str, str] | None = None,
) -> dict[str, Any]:

    action = {
        "section": section,
    }

    if dashboard_filters is not None:
        action["filters"] = dashboard_filters

    return action


# Historical passenger analytics

def handle_passengers(
    intent: dict[str, Any],
    mode: str | None,
) -> dict[str, Any]:

    if intent.get("month"):
        return {
            "text": (
                "Monthly boarding figures aren't available. "
                "I can provide annual or January–September totals."
            )
        }

    period = intent.get("period") or "annual"

    if period not in PASSENGER_PERIODS:
        raise ValueError("Unsupported passenger period.")

    period_label = PASSENGER_PERIODS[period]

    transport_label = mode or "all transport modes"

    rows = [
        row
        for row in boardings()
        if row["period"] == period
        and row["mode"] == (mode or "Total")
    ]

    available_years = sorted({
        row["year"]
        for row in rows
    })

    requested_years = intent.get("years") or available_years

    if not isinstance(requested_years, list) or not all(
        type(year) is int for year in requested_years
    ):
        raise ValueError("Passenger years must be integers.")

    selected = sorted(
        [
            row
            for row in rows
            if row["year"] in requested_years
        ],
        key=lambda row: row["year"],
    )

    missing_years = sorted(
        set(requested_years) - set(available_years)
    )

    if not selected:
        available = (
            format_years(available_years)
            if available_years
            else "none for this selection"
        )
        requested = (
            format_years(requested_years)
            if requested_years
            else "the requested selection"
        )

        return {
            "text": (
                f"No {period_label} boarding data is available "
                f"for {requested}. "
                f"Available years: {available}."
            )
        }

    if len(selected) == 1:
        row = selected[0]
        period_description = (
            "full-year"
            if period == "annual"
            else "January–September"
        )
        transport_description = (
            f"for {transport_label}"
            if mode
            else "across all transport modes"
        )
        text = (
            f"{row['year']} {period_description}: "
            f"{format_number(row['boardings'])} boardings "
            f"{transport_description}."
        )

        if missing_years:
            text += (
                f" No data for {format_years(missing_years)}."
            )
        else:
            text += " Boardings are not unique passengers."

        return {
            "text": text,
            "sources": [row["source"]],
        }

    lines = [
        f"{period_label.capitalize()} boardings for {transport_label}:",
    ]

    for row in selected:
        lines.append(
            f"• {row['year']}: "
            f"{format_number(row['boardings'])} boardings"
        )

    if len(selected) == 2:
        previous, current = selected

        if previous["boardings"] > 0:
            difference = (
                current["boardings"]
                - previous["boardings"]
            )

            percentage = (
                difference / previous["boardings"]
            ) * 100

            lines.append("")

            if difference > 0:
                lines.append(
                    f"Passenger boardings increased by "
                    f"{percentage:.1f}%, representing "
                    f"{format_number(difference)} "
                    "additional boardings. 📈"
                )

            elif difference < 0:
                lines.append(
                    f"Passenger boardings decreased by "
                    f"{abs(percentage):.1f}%, representing "
                    f"{format_number(abs(difference))} "
                    "fewer boardings."
                )

            else:
                lines.append(
                    "Passenger boardings remained unchanged."
                )

    if missing_years:
        lines.extend([
            "",
            (
                "I couldn't find data for: "
                f"{format_years(missing_years)}."
            ),
            (
                "Available years: "
                f"{format_years(available_years)}."
            ),
        ])

    lines.extend([
        "",
        "Boardings are not unique passengers.",
    ])

    return {
        "text": "\n".join(lines),

        "chart": create_chart(
            title="Actual passenger boardings",
            labels=[
                str(row["year"])
                for row in selected
            ],
            values=[
                row["boardings"]
                for row in selected
            ],
        ),

        "action": create_dashboard_action(
            section="passengers",
        ),

        "sources": sorted({
            row["source"]
            for row in selected
        }),
    }


# Scheduled transport analytics

def handle_schedule(
    intent: dict[str, Any],
    mode: str | None,
) -> dict[str, Any]:

    start = (
        date.fromisoformat(intent["start_date"])
        if intent.get("start_date")
        else None
    )

    end = (
        date.fromisoformat(intent["end_date"])
        if intent.get("end_date")
        else None
    )

    coverage = filters()["date_range"]

    minimum_date = date.fromisoformat(
        str(coverage["start_date"])[:10]
    )

    maximum_date = date.fromisoformat(
        str(coverage["end_date"])[:10]
    )

    if start and end and start > end:
        return {
            "text": (
                "It looks like your start date is after "
                "your end date. Could you check the dates "
                "and try again?"
            )
        }

    outside_coverage = any(
        selected_date is not None
        and not minimum_date <= selected_date <= maximum_date
        for selected_date in (start, end)
    )

    if outside_coverage:
        return {
            "text": (
                "I couldn't find scheduled transport data "
                "for those dates.\n\n"
                "Our current dataset covers:\n"
                f"• From: {minimum_date:%d %B %Y}\n"
                f"• To: {maximum_date:%d %B %Y}\n\n"
                "Would you like to explore a date "
                "within this period?"
            )
        }

    rows = modes(
        Filters(
            start_date=start,
            end_date=end,
            mode=mode,
        )
    )

    if not rows:
        return {
            "text": (
                "I couldn't find any scheduled journeys "
                "matching your selection. Try another "
                "transport mode or date range."
            )
        }

    total_journeys = sum(
        row["scheduled_journeys"]
        for row in rows
    )

    transport_label = mode or "all transport modes"

    lines = [
        f"Here's the scheduled service information "
        f"for {transport_label}. 🚍",
        "",
        f"Total scheduled journeys: "
        f"{format_number(total_journeys)}",
        "",
    ]

    for row in rows:
        lines.append(
            f"• {row['transport_mode']}: "
            f"{format_number(row['scheduled_journeys'])}"
        )

    lines.extend([
        "",
        "These are planned transport services, "
        "not actual passenger trips.",
        "",
        "I've also prepared the corresponding "
        "dashboard view for you.",
    ])

    return {
        "text": "\n".join(lines),

        "chart": create_chart(
            title="Scheduled journeys",
            labels=[
                row["transport_mode"]
                for row in rows
            ],
            values=[
                row["scheduled_journeys"]
                for row in rows
            ],
        ),

        "action": create_dashboard_action(
            section="overview",
            dashboard_filters={
                "start_date": str(start or ""),
                "end_date": str(end or ""),
                "mode": mode or "",
                "route_id": "",
            },
        ),
    }


# Dashboard reset

def handle_reset() -> dict[str, Any]:

    return {
        "text": (
            "All done! 😊 I've reset your scheduled "
            "transport dashboard filters. "
            "You can explore the full dataset again."
        ),

        "action": create_dashboard_action(
            section="overview",
            dashboard_filters={
                "start_date": "",
                "end_date": "",
                "mode": "",
                "route_id": "",
            },
        ),
    }


# Journey planning

def handle_journey(
    intent: dict[str, Any],
) -> dict[str, Any]:

    origin = intent.get("origin")
    destination = intent.get("destination")

    if not origin and not destination:
        return {
            "text": (
                "Of course! I'd love to help you "
                "plan your journey. 😊\n\n"
                "Where are you travelling from, "
                "and where would you like to go?"
            )
        }

    if not origin:
        return {
            "text": (
                f"Let's find a route to {destination}! "
                "Where will you be travelling from?"
            )
        }

    if not destination:
        return {
            "text": (
                f"You're starting from {origin}. "
                "Where would you like to go?"
            )
        }

    message, journeys = plan(
        origin,
        destination,
    )

    if not journeys:
        return {
            "text": (
                "I couldn't find a suitable journey "
                "right now.\n\n"
                f"{message}"
            ),
            "journeys": [],
        }

    fastest_journey = min(
        journeys,
        key=lambda journey: journey["duration"],
    )

    duration = round(
        fastest_journey["duration"] / 60
    )

    walking_distance = round(
        fastest_journey.get("walkDistance") or 0
    )

    text = (
        "I've found some journey options for you! 🚍\n\n"
        f"From: {origin}\n"
        f"To: {destination}\n\n"
        f"Fastest returned option: approximately "
        f"{duration} minutes.\n"
        f"Walking distance: {walking_distance} metres.\n\n"
        "You can find the detailed journey options below.\n\n"
        f"{message}\n\n"
        "Have a safe journey! 😊"
    )

    return {
        "text": text,
        "journeys": journeys,
    }


# Live transport information

def handle_live(
    intent: dict[str, Any],
    mode: str | None,
    live: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:

    vehicles = live or get_live_snapshot() or []

    if not vehicles:
        return {
            "text": (
                "I couldn't retrieve any recent vehicle "
                "positions from HSL right now.\n\n"
                "This doesn't necessarily mean that "
                "public transport isn't operating. "
                "The live GPS feed may be temporarily "
                "unavailable.\n\n"
                "Would you like to check scheduled "
                "services instead?"
            )
        }

    route = str(
        intent.get("route") or ""
    ).strip().lower()

    selected = [
        vehicle
        for vehicle in vehicles
        if (
            not mode
            or vehicle.get("mode") == mode
        )
        and (
            not route
            or str(
                vehicle.get("route", "")
            ).lower() == route
        )
    ]

    transport_label = mode or "public transport"

    route_label = (
        f" on route {route.upper()}"
        if route
        else ""
    )

    if not selected:
        return {
            "text": (
                f"I couldn't find any matching "
                f"{transport_label.lower()} vehicles"
                f"{route_label} in the recent GPS snapshot.\n\n"
                "There may still be scheduled services "
                "operating that weren't captured in "
                "this snapshot."
            ),

            "action": create_dashboard_action(
                section="live",
            ),
        }

    lines = [
        "I've checked the recent HSL GPS data for you. 📡",
        "",
        (
            f"Matching {transport_label.lower()} vehicles"
            f"{route_label}: {format_number(len(selected))}"
        ),
    ]

    if not mode:
        mode_counts = {}

        for vehicle in selected:
            vehicle_mode = vehicle.get(
                "mode",
                "Unknown",
            )

            mode_counts[vehicle_mode] = (
                mode_counts.get(vehicle_mode, 0) + 1
            )

        lines.append("")

        for vehicle_mode, count in sorted(
            mode_counts.items()
        ):
            lines.append(
                f"• {vehicle_mode}: {format_number(count)}"
            )

    lines.extend([
        "",
        "These figures represent vehicles observed "
        "in a recent GPS snapshot, not the complete "
        "operating fleet.",
    ])

    return {
        "text": "\n".join(lines),

        "action": create_dashboard_action(
            section="live",
        ),
    }


# General conversation

def handle_help(
    intent: dict[str, Any],
) -> dict[str, Any]:

    message = intent.get("message")

    if isinstance(message, str) and message.strip():
        return {
            "text": message.strip(),
        }

    return {
        "text": (
            "I'm Navora, your TransitLens AI assistant. "
            "I can help with Helsinki journeys, passenger data, "
            "scheduled services, and live vehicles."
        )
    }


# Intent dispatcher

def answer(
    intent: dict[str, Any],
    live: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:

    kind = intent.get("intent")

    mode = normalize_mode(
        intent.get("mode")
    )

    if kind == "passengers":
        return handle_passengers(intent, mode)

    if kind == "schedule":
        return handle_schedule(intent, mode)

    if kind == "reset":
        return handle_reset()

    if kind == "journey":
        return handle_journey(intent)

    if kind == "live":
        return handle_live(intent, mode, live)

    return handle_help(intent)


# Assistant API endpoint

@router.post("/chat")
def chat(body: ChatRequest):

    started_at = perf_counter()

    try:
        messages = [
            {
                "role": message.get("role", "user"),
                "content": message.get(
                    "content",
                    "",
                )[:MAX_MESSAGE_LENGTH],
            }
            for message in body.messages
        ]

        classification_started = perf_counter()

        intent = classify(messages)

        logger.info(
            "AI classification: %.2f seconds | Intent: %s",
            perf_counter() - classification_started,
            intent.get("intent"),
        )

        service_started = perf_counter()

        response = answer(
            intent,
            body.live,
        )

        logger.info(
            "Transport service: %.2f seconds",
            perf_counter() - service_started,
        )

        return response

    except (ValueError, KeyError, TypeError) as error:
        logger.warning(
            "Assistant processing error: %s",
            type(error).__name__,
        )

        raise HTTPException(
            status_code=422,
            detail=(
                "Sorry, I couldn't process that request. "
                "Could you try rephrasing your question?"
            ),
        ) from error

    except TimeoutError as error:
        logger.warning(
            "Assistant request timed out."
        )

        raise HTTPException(
            status_code=504,
            detail=(
                "Sorry, the transport service is taking "
                "longer than expected. Please try "
                "again in a moment."
            ),
        ) from error

    except HTTPError as error:
        logger.error(
            "External API returned HTTP %s",
            error.code,
        )

        raise HTTPException(
            status_code=502,
            detail=(
                "I'm having trouble connecting to "
                "one of my information services. "
                "Please try again shortly."
            ),
        ) from error

    except URLError as error:
        logger.warning(
            "External service connection failed."
        )

        raise HTTPException(
            status_code=502,
            detail=(
                "I couldn't connect to the transport "
                "information service right now. "
                "Please try again in a moment."
            ),
        ) from error

    finally:
        logger.info(
            "Total assistant response time: %.2f seconds",
            perf_counter() - started_at,
        )
