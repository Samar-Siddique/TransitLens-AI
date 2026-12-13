from pathlib import Path
import os
DATA = Path(os.environ.get('TRANSITLENS_DATA', Path(__file__).resolve().parent.parent / 'data' / 'processed')).resolve()
FILES = ['active_service_dates','correlation','daily_transport','dashboard_kpis','duration_distribution','headway_sample','headway_summary','heatmap','hourly_patterns','mode_distribution','route_ranking','scatter_sample','scheduled_journeys','stop_metrics','stop_times','treemap','trip_metrics']
