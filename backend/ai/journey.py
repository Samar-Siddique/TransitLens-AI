
from typing import Any
from urllib.parse import urlencode

from .provider import request_json, setting


# API configuration

GEOCODING_URL = "https://api.digitransit.fi/geocoding/v1/search"

DEFAULT_ROUTING_URL = (
    "https://api.digitransit.fi/routing/v2/hsl/gtfs/v1"
)

MAX_ITINERARIES = 3

USER_AGENT = "TransitLensAI/1.0"


# GraphQL query

JOURNEY_QUERY = """
query PlanJourney(
    $a: InputCoordinates!,
    $b: InputCoordinates!,
    $limit: Int!
) {
    plan(
        from: $a,
        to: $b,
        numItineraries: $limit
    ) {
        itineraries {
            duration
            walkDistance

            legs {
                mode
                startTime
                endTime

                from {
                    name
                }

                to {
                    name
                }

                route {
                    shortName
                }
            }
        }
    }
}
"""


# API headers

def build_headers(api_key: str) -> dict[str, str]:
    return {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": USER_AGENT,
        "digitransit-subscription-key": api_key,
    }


# Location geocoding

def locate(
    place: str,
    headers: dict[str, str],
) -> tuple[dict[str, float], str]:

    place = place.strip()

    if not place:
        raise ValueError("Location cannot be empty.")

    params = {
        "text": place,
        "size": 1,
        "boundary.country": "FIN",
    }

    url = f"{GEOCODING_URL}?{urlencode(params)}"

    result = request_json(
        url,
        headers=headers,
    )

    features = result.get("features", [])

    if not features:
        raise ValueError(
            f"No location found for '{place}'. "
            "Please provide a more specific location."
        )

    feature = features[0]

    longitude, latitude = feature["geometry"]["coordinates"]

    coordinates = {
        "lat": latitude,
        "lon": longitude,
    }

    label = feature.get("properties", {}).get(
        "label",
        place,
    )

    return coordinates, label


# Fetch journey itineraries

def fetch_itineraries(
    origin: dict[str, float],
    destination: dict[str, float],
    headers: dict[str, str],
) -> list[dict[str, Any]]:

    routing_url = (
        setting("DIGITRANSIT_ROUTING_URL")
        or DEFAULT_ROUTING_URL
    )

    payload = {
        "query": JOURNEY_QUERY,
        "variables": {
            "a": origin,
            "b": destination,
            "limit": MAX_ITINERARIES,
        },
    }

    result = request_json(
        routing_url,
        payload,
        headers,
    )

    errors = result.get("errors")

    if errors:
        error_message = errors[0].get(
            "message",
            "Unknown routing error.",
        )

        raise ValueError(
            f"Routing API rejected the query: {error_message}"
        )

    plan_data = (
        (result.get("data") or {}).get("plan")
        or {}
    )

    itineraries = plan_data.get("itineraries") or []

    return sorted(
        itineraries,
        key=lambda itinerary: itinerary["duration"],
    )


# Journey planning service

def plan(
    origin: str,
    destination: str,
) -> tuple[str, list[dict[str, Any]]]:

    api_key = setting("DIGITRANSIT_API_KEY")

    if not api_key:
        return (
            "Journey planning requires DIGITRANSIT_API_KEY.",
            [],
        )

    headers = build_headers(api_key)

    origin_coordinates, origin_label = locate(
        origin,
        headers,
    )

    destination_coordinates, destination_label = locate(
        destination,
        headers,
    )

    itineraries = fetch_itineraries(
        origin_coordinates,
        destination_coordinates,
        headers,
    )

    if not itineraries:
        return (
            f"No journey options found from "
            f"{origin_label} to {destination_label}. "
            "Please check your locations or try again later.",
            [],
        )

    message = (
        f"Journey options: "
        f"{origin_label} → {destination_label}.\n\n"
        f"Found {len(itineraries)} journey options, "
        "sorted by shortest travel duration.\n"
        "Verify the resolved locations before travelling. "
        "Times are supplied by Digitransit."
    )

    return message, itineraries
