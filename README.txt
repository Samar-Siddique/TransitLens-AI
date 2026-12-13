
# TransitLens AI

### Explore the city in motion.

An AI-powered public transport analytics and visualization platform for the Helsinki metropolitan region, combining interactive data visualization, real-time vehicle tracking, historical passenger insights, and intelligent journey planning.

![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript)
![Python](https://img.shields.io/badge/Python-Backend-3776AB?logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi)
![DuckDB](https://img.shields.io/badge/DuckDB-Analytics-FFF000)
![Gemini AI](https://img.shields.io/badge/Gemini-Artificial_Intelligence-4285F4)

---

## Project Overview

TransitLens AI transforms Helsinki Region Transport (HSL) open data into an interactive mobility intelligence platform.

The project combines data engineering, visual analytics, real-time data processing, and artificial intelligence to make public transportation data more accessible, understandable, and actionable.

## Key Features

- Interactive public transport analytics dashboard
- Scheduled journey and service frequency analysis
- Geographical transport network visualization
- Real-time vehicle tracking using MQTT
- Historical passenger boarding analytics
- AI-powered conversational assistant
- Natural language data exploration
- Dynamic chart generation
- Intelligent public transport journey planning
- Advanced filtering by date, route, and transport mode
- Responsive design for desktop, tablet, and mobile
- Light and dark themes
- Animated transport network visualization

## Dataset Overview

The development dataset covers 60 days of scheduled public transport services across the Helsinki metropolitan region.

| Metric | Value |
|---|---:|
| Scheduled journeys | 1,227,564 |
| Stop-time records | 13,145,209 |
| Transport routes | 456 |
| Active stops | 8,255 |
| Transport modes | 5 |
| Dataset coverage | 60 days |
| Average daily journeys | 20,459 |

### Supported Transport Modes

- Bus
- Tram
- Train
- Metro
- Ferry

These figures represent the development dataset snapshot. Results may change when the GTFS dataset is refreshed.

## Data Visualizations

The platform includes multiple visualization techniques:

- Interactive geographical maps
- Time-series line charts
- Transport distribution charts
- Hourly and weekly heatmaps
- Route ranking bar charts
- Stacked area charts
- Scatter plots
- Histograms
- Box plots
- Treemaps
- Correlation matrices
- Historical passenger comparison charts

## AI-Powered Assistant

TransitLens AI integrates Google Gemini to provide conversational access to transport information.

The assistant can interpret natural language questions, retrieve relevant analytics, generate charts, navigate dashboard sections, and request journey options from Digitransit.

### Example Queries

- Compare passenger boardings in 2024 and 2025.
- Show scheduled Metro services.
- How many live buses are being tracked?
- How can I travel from Myyrmäki to Arcada University?

Numerical answers are retrieved from the underlying data and backend services rather than generated independently by the language model.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, JavaScript, Vite |
| UI and Styling | Tailwind CSS, Framer Motion, Lucide Icons |
| State and Data Fetching | TanStack Query |
| Data Visualization | Apache ECharts |
| Interactive Maps | React Leaflet, OpenStreetMap |
| Backend | Python, FastAPI |
| Data Processing | Pandas |
| Analytical Database | DuckDB |
| Data Storage | Apache Parquet, CSV |
| Artificial Intelligence | Google Gemini API |
| Journey Planning | Digitransit API |
| Real-Time Communication | MQTT |
| Version Control | Git and GitHub |

## System Architecture

```mermaid
flowchart TD
    A[HSL GTFS Data] --> B[Python Data Processing]
    C[Historical Passenger Data] --> B
    B --> D[Parquet and CSV]
    D --> E[DuckDB]
    E --> F[FastAPI Backend]
    F --> G[React Dashboard]

    H[HSL Live MQTT Feed] --> G
    H --> I[AI Assistant Backend]

    G --> I
    I --> J[Google Gemini API]
    I --> K[Digitransit API]
    I --> F
```

## Project Structure

```text
TransitLens-AI/
├── backend/
│   ├── ai/
│   ├── routers/
│   ├── services/
│   ├── database.py
│   └── main.py
├── frontend/
│   ├── src/
│   └── package.json
├── data/
│   ├── raw/
│   └── processed/
├── scripts/
├── notebooks/
├── .env.assistant.example
├── .gitignore
├── AI_SETUP.md
├── PASSENGER_ANALYTICS_README.md
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Samar-Siddique/TransitLens-AI.git

cd TransitLens-AI
```

### 2. Create a Python Virtual Environment

```bash
python -m venv .venv
```

Windows (Git Bash):

```bash
source .venv/Scripts/activate
```

Linux or macOS:

```bash
source .venv/bin/activate
```

### 3. Install Backend Dependencies

```bash
python -m pip install -r backend/requirements.txt
python -m pip install "paho-mqtt>=2,<3"
```

### 4. Prepare the Dataset

Large raw and processed datasets are intentionally excluded from the repository.

Download the official HSL GTFS dataset:

https://infopalvelut.storage.hsldev.com/gtfs/hsl.zip

Extract the dataset into `data/raw/` and use the data preparation scripts provided in the `scripts/` directory to generate the required analytical datasets.

For historical passenger data preparation, refer to `PASSENGER_ANALYTICS_README.md`.

### 5. Configure Environment Variables

Create a `.env.assistant` file using `.env.assistant.example` as a template.

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.1-flash-lite

DIGITRANSIT_API_KEY=your_digitransit_api_key
DIGITRANSIT_ROUTING_URL=https://api.digitransit.fi/routing/v2/hsl/gtfs/v1
```

Never commit actual API credentials to GitHub.

For additional configuration details, refer to `AI_SETUP.md`.

### 6. Start the Backend

From the project root:

```bash
python -m uvicorn backend.main:app --reload
```

Backend API:

http://localhost:8000

Interactive API documentation:

http://localhost:8000/docs

### 7. Start the Frontend

Open a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite.

## Data Sources

- [HSL Open Data](https://www.hsl.fi/en/opendata)
- [HSL GTFS Dataset](https://infopalvelut.storage.hsldev.com/gtfs/hsl.zip)
- [Digitransit](https://digitransit.fi/)
- [OpenStreetMap](https://www.openstreetmap.org/)
- [Google Gemini API](https://ai.google.dev/)

## Data Interpretation and Limitations

- Scheduled journeys represent planned services rather than confirmed vehicle movements.
- Scheduled headways do not represent actual passenger waiting times.
- Historical passenger statistics represent boardings rather than unique passengers.
- Live vehicle counts represent received vehicle positions rather than the complete operating fleet.
- Journey planning depends on external API availability.
- This is an independent academic project and is not an official HSL service.

## Future Enhancements

- Predictive transport demand analytics
- Historical vehicle movement analysis
- Service disruption monitoring
- Transport delay prediction
- Expanded geographical coverage
- Cloud deployment

## Academic Information

**University:** Arcada University of Applied Sciences

**Programme:** Master's in Machine Intelligence and Data Sciences

**Course:** Visualisation and Narration with Data

**Location:** Helsinki, Finland

## Developer

**Samar Siddique**

Software Developer | AI & Data Science Master's Student

[GitHub Profile](https://github.com/Samar-Siddique)

---

Built to make urban mobility data more accessible, understandable, and actionable.
