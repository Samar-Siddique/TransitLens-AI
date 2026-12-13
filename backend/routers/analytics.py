from fastapi import APIRouter, Depends, Query
from ..services.analytics import Filters, ROUTES, HEADWAYS, hourly
from ..database import query
from ..config import DATA, FILES
router = APIRouter(prefix='/api')

@router.get('/health')
def health():
    missing = [n for n in FILES if not (DATA / (n+'.parquet')).is_file()]
    return {'status':'ready' if not missing else 'missing_files','missing_files':missing}

@router.get('/filters')
def filters():
    return {'date_range':query('SELECT MIN(service_date) AS start_date, MAX(service_date) AS end_date FROM scheduled_journeys')[0], 'modes':query('SELECT DISTINCT transport_mode FROM scheduled_journeys ORDER BY 1'), 'routes':query('SELECT DISTINCT route_id,route_short_name,route_long_name,transport_mode FROM scheduled_journeys ORDER BY transport_mode,route_short_name')}

@router.get('/overview')
def overview(f: Filters = Depends()):
    return f.run('''SELECT COUNT(*) AS total_journeys, COUNT(DISTINCT route_id) AS active_routes, COUNT(DISTINCT transport_mode) AS transport_modes, COUNT(DISTINCT service_date) AS service_days, ROUND(COUNT(*)*1.0/NULLIF(COUNT(DISTINCT service_date),0),2) AS average_daily_journeys, ROUND(AVG(duration_minutes),2) AS average_duration_minutes, ROUND(AVG(trip_distance),2) AS average_trip_distance, ROUND(AVG(total_stop_visits),2) AS average_stop_visits FROM j''')[0]

@router.get('/transport-modes')
def modes(f: Filters = Depends()):
    return f.run('''SELECT transport_mode, COUNT(*) AS scheduled_journeys, COUNT(DISTINCT route_id) AS total_routes, ROUND(AVG(duration_minutes),2) AS average_duration, ROUND(COUNT(*)*100.0/SUM(COUNT(*)) OVER (),2) AS percentage FROM j GROUP BY transport_mode ORDER BY scheduled_journeys DESC''')

@router.get('/daily-activity')
def daily(f: Filters = Depends()):
    return f.run('SELECT service_date,transport_mode,COUNT(*) AS scheduled_journeys FROM j GROUP BY ALL ORDER BY service_date,transport_mode')

@router.get('/heatmap')
def heatmap(f: Filters = Depends()): return hourly(f,True)

@router.get('/hourly-patterns')
def patterns(f: Filters = Depends()): return hourly(f)

@router.get('/routes')
def routes(f: Filters = Depends(), limit: int = Query(456,ge=1,le=1000)):
    return f.run(ROUTES + f' LIMIT {limit}')

@router.get('/treemap')
def treemap(f: Filters = Depends()): return f.run(ROUTES)

@router.get('/stops')
def stops(f: Filters = Depends()):
    return f.run(''' , weights AS (SELECT trip_id,route_id,transport_mode,COUNT(*) AS n FROM j GROUP BY ALL), activity AS (SELECT CAST(st.stop_id AS VARCHAR) AS stop_id,w.transport_mode,SUM(w.n) AS scheduled_stop_visits,SUM(CASE WHEN st.pickup_type=0 THEN w.n ELSE 0 END) AS regular_pickup_events,COUNT(DISTINCT w.route_id) AS connected_routes FROM stop_times st JOIN weights w ON st.trip_id=w.trip_id GROUP BY ALL) SELECT a.*,s.stop_name,s.stop_lat,s.stop_lon,s.zone_id FROM activity a JOIN stop_metrics s ON a.stop_id=CAST(s.stop_id AS VARCHAR) AND a.transport_mode=s.transport_mode ORDER BY scheduled_stop_visits DESC''')

@router.get('/durations')
def durations(f: Filters = Depends()):
    return f.run('SELECT transport_mode,FLOOR(duration_minutes/5)::INTEGER*5 AS duration_bin,COUNT(*) AS scheduled_journeys FROM j GROUP BY ALL ORDER BY duration_bin,transport_mode')

@router.get('/headways')
def headways(f: Filters = Depends()):
    return f.run(HEADWAYS + '''SELECT transport_mode,COUNT(*) AS total_intervals,ROUND(AVG(headway_minutes),2) AS average_headway,MEDIAN(headway_minutes) AS median_headway,QUANTILE_CONT(headway_minutes,0.25) AS q1,QUANTILE_CONT(headway_minutes,0.75) AS q3,MIN(headway_minutes) AS minimum_headway,MAX(headway_minutes) AS maximum_headway FROM h GROUP BY transport_mode ORDER BY median_headway''')

@router.get('/scatter')
def scatter(f: Filters = Depends(), limit: int = Query(10000,ge=1,le=20000)):
    return f.run(f'SELECT transport_mode,route_short_name,trip_distance,duration_minutes,total_stop_visits FROM j ORDER BY HASH(trip_id,service_date,42) LIMIT {limit}')

@router.get('/correlation')
def correlation(f: Filters = Depends()):
    return f.run('SELECT transport_mode,ROUND(CORR(trip_distance,duration_minutes),4) AS distance_duration_correlation FROM j GROUP BY transport_mode ORDER BY transport_mode')
