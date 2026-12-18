import unittest
from unittest.mock import patch

from backend.ai.router import format_number, handle_passengers


class PassengerAnswerTests(unittest.TestCase):
    rows = [
        {
            "period": "annual",
            "year": 2019,
            "mode": "Total",
            "boardings": 396_932_000,
            "source": "2019-report.pdf",
        },
        {
            "period": "annual",
            "year": 2022,
            "mode": "Total",
            "boardings": 303_513_000,
            "source": "2022-report.pdf",
        },
    ]

    def test_single_year_answer_is_concise_and_has_no_chart(self):
        with patch("backend.ai.router.boardings", return_value=self.rows):
            response = handle_passengers({"years": [2022]}, None)

        self.assertEqual(
            response["text"],
            "2022 full-year: 303.5 million boardings across all "
            "transport modes. Boardings are not unique passengers.",
        )
        self.assertNotIn("chart", response)
        self.assertNotIn("action", response)

    def test_missing_year_reports_available_data_without_chart(self):
        with patch("backend.ai.router.boardings", return_value=self.rows):
            response = handle_passengers({"years": [2020]}, None)

        self.assertEqual(
            response["text"],
            "No full-year boarding data is available for 2020. "
            "Available years: 2019, 2022.",
        )
        self.assertNotIn("chart", response)

    def test_multi_year_comparison_keeps_chart(self):
        with patch("backend.ai.router.boardings", return_value=self.rows):
            response = handle_passengers(
                {"years": [2019, 2022]},
                None,
            )

        self.assertEqual(
            response["chart"]["labels"],
            ["2019", "2022"],
        )
        self.assertEqual(
            response["chart"]["values"],
            [396_932_000, 303_513_000],
        )

    def test_formats_large_chat_numbers_as_magnitudes(self):
        self.assertEqual(format_number(360_822_000), "360.8 million")
        self.assertEqual(format_number(1_260_000_000), "1.3 billion")
        self.assertEqual(format_number(999), "999")


if __name__ == "__main__":
    unittest.main()
