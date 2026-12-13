from datetime import date
from fastapi import HTTPException
from ..database import query

class Filters:
    def __init__(self, start_date: date | None = None, end_date: date | None = None, mode: str | None = None, route_id: str | None = None):
        if start_date and end_date and start_date > end_date:
            raise HTTPException(422, 'start_date must not exceed end_date')
        if mode and mode not in ('Bus','Tram','Train','Metro','Ferry'):
            raise HTTPException(422, 'Unknown transport mode')
        self.params = []
        conditions = []
        for col, op, val in [('service_date','>=',start_date),('service_date','<=',end_date),('transport_mode','=',mode),('route_id','=',route_id)]:
            if val is not None:
                conditions.append(f'{col} {op} ?'); self.params.append(val)
        self.cte = 'WITH j AS (SELECT * FROM scheduled_journeys' + (' WHERE ' + ' AND '.join(conditions) if conditions else '') + ')'
    def run(self, sql):
        return query(self.cte + ' ' + sql, self.params)

ROUTES = '''SELECT route_id, route_short_name, route_long_name, transport_mode, COUNT(*) AS scheduled_journeys, ROUND(AVG(duration_minutes),2) AS average_duration, ROUND(AVG(trip_distance),2) AS average_distance FROM j GROUP BY ALL ORDER BY scheduled_journeys DESC, route_id'''
HEADWAYS = ''' , departures AS (SELECT *, LAG(scheduled_departure) OVER (PARTITION BY service_date,route_id,direction_id,shape_id ORDER BY scheduled_departure,trip_id) AS previous_departure FROM j), h AS (SELECT transport_mode, DATE_DIFF('second',previous_departure,scheduled_departure)/60.0 AS headway_minutes FROM departures WHERE previous_departure IS NOT NULL) '''

def hourly(f, heatmap=False):
    group = 'day_number, day_name' if heatmap else 'day_type'
    key = 'day_number' if heatmap else 'day_type'
    # Denominators use all feed service dates in the selected range, not only dates with selected mode/route activity.
    return f.run(f''' , days AS (SELECT {key}, COUNT(DISTINCT service_date) AS days FROM scheduled_journeys WHERE service_date BETWEEN (SELECT MIN(service_date) FROM j) AND (SELECT MAX(service_date) FROM j) GROUP BY {key}), counts AS (SELECT {group},clock_hour,transport_mode,COUNT(*) AS total_journeys FROM j GROUP BY ALL) SELECT counts.*, ROUND(total_journeys*1.0/days,2) AS average_journeys FROM counts JOIN days USING ({key}) ORDER BY {key},clock_hour,transport_mode''')
