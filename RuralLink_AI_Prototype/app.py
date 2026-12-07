import os
import requests

from datetime import datetime, timezone
from flask import Flask, jsonify, render_template, request, send_from_directory


# =========================================
# RURALCONNECT AI
# FINAL FLASK BACKEND
# PORT: 5004
# =========================================

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

app = Flask(__name__)

PORT = int(os.environ.get("PORT", 5004))

SESSION = requests.Session()
SESSION.headers.update({
    "User-Agent": "RuralConnectAI/1.0"
})

REQUEST_TIMEOUT = 25


# =========================================
# COMMON API HELPER
# =========================================

def api_get(url, params=None, timeout=REQUEST_TIMEOUT):
    response = SESSION.get(
        url,
        params=params,
        timeout=timeout
    )

    response.raise_for_status()
    return response.json()


def error_response(message, status=500):
    return jsonify({
        "success": False,
        "error": message,
        "updated_at": datetime.now(timezone.utc).isoformat()
    }), status


def get_coordinates():
    try:
        latitude = float(request.args.get("lat"))
        longitude = float(request.args.get("lon"))

        if not (-90 <= latitude <= 90):
            raise ValueError()

        if not (-180 <= longitude <= 180):
            raise ValueError()

        return latitude, longitude

    except (TypeError, ValueError):
        return None, None


# =========================================
# MAIN WEBSITE
# =========================================

@app.route("/")
def home():
    return render_template("index.html")


# =========================================
# PWA FILE ROUTES
# =========================================

@app.route("/manifest.json")
def manifest():
    return send_from_directory(
        BASE_DIR,
        "manifest.json",
        mimetype="application/manifest+json"
    )


@app.route("/service-worker.js")
def service_worker():
    response = send_from_directory(
        BASE_DIR,
        "service-worker.js",
        mimetype="application/javascript"
    )

    response.headers["Service-Worker-Allowed"] = "/"
    response.headers["Cache-Control"] = "no-cache"

    return response


# =========================================
# HEALTH CHECK
# =========================================

@app.route("/api/health")
def health():
    return jsonify({
        "success": True,
        "application": "RuralConnect AI",
        "status": "running",
        "port": PORT,
        "updated_at": datetime.now(timezone.utc).isoformat()
    })


# =========================================
# GEOCODING
# =========================================

@app.route("/api/geocode")
def geocode():

    query = request.args.get("q", "").strip()

    if not query:
        query = request.args.get("name", "").strip()

    if not query:
        return error_response(
            "Please enter a location.",
            400
        )

    try:
        data = api_get(
            "https://geocoding-api.open-meteo.com/v1/search",
            params={
                "name": query,
                "count": 10,
                "language": "en",
                "format": "json"
            }
        )

        return jsonify({
            "success": True,
            "results": data.get("results", [])
        })

    except requests.RequestException as error:
        return error_response(
            f"Geocoding service unavailable: {error}",
            503
        )


# =========================================
# WEATHER API
# =========================================

@app.route("/api/weather")
def weather():

    latitude, longitude = get_coordinates()

    if latitude is None:
        return error_response(
            "Valid latitude and longitude are required.",
            400
        )

    params = {
        "latitude": latitude,
        "longitude": longitude,

        "current": (
            "temperature_2m,"
            "relative_humidity_2m,"
            "apparent_temperature,"
            "is_day,"
            "precipitation,"
            "rain,"
            "showers,"
            "weather_code,"
            "cloud_cover,"
            "pressure_msl,"
            "wind_speed_10m,"
            "wind_direction_10m,"
            "wind_gusts_10m"
        ),

        "hourly": (
            "temperature_2m,"
            "precipitation_probability,"
            "precipitation,"
            "rain,"
            "showers,"
            "weather_code,"
            "wind_speed_10m,"
            "wind_direction_10m"
        ),

        "daily": (
            "weather_code,"
            "temperature_2m_max,"
            "temperature_2m_min,"
            "sunrise,"
            "sunset,"
            "precipitation_sum,"
            "precipitation_probability_max,"
            "wind_speed_10m_max"
        ),

        "past_days": 1,
        "forecast_days": 7,
        "timezone": "auto",
        "wind_speed_unit": "kmh"
    }

    try:
        data = api_get(
            "https://api.open-meteo.com/v1/forecast",
            params=params
        )

        return jsonify({
            "success": True,
            "location": {
                "latitude": latitude,
                "longitude": longitude,
                "timezone": data.get("timezone"),
                "timezone_abbreviation": data.get(
                    "timezone_abbreviation"
                )
            },
            "current": data.get("current", {}),
            "hourly": data.get("hourly", {}),
            "daily": data.get("daily", {}),
            "units": {
                "temperature": "°C",
                "wind_speed": "km/h",
                "precipitation": "mm"
            },
            "source": "Open-Meteo",
            "updated_at": datetime.now(timezone.utc).isoformat()
        })

    except requests.RequestException as error:
        return error_response(
            f"Weather service unavailable: {error}",
            503
        )


# =========================================
# EARTHQUAKE DATA - USGS
# =========================================

@app.route("/api/earthquakes")
def earthquakes():

    try:
        data = api_get(
            "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson"
        )

        return jsonify({
            "success": True,
            "features": data.get("features", []),
            "metadata": data.get("metadata", {}),
            "source": "USGS",
            "updated_at": datetime.now(timezone.utc).isoformat()
        })

    except requests.RequestException as error:
        return error_response(
            f"Earthquake service unavailable: {error}",
            503
        )


# =========================================
# DISASTER EVENTS - NASA EONET
# =========================================

@app.route("/api/disasters")
def disasters():

    try:
        data = api_get(
            "https://eonet.gsfc.nasa.gov/api/v3/events",
            params={
                "status": "open",
                "limit": 100
            }
        )

        return jsonify({
            "success": True,
            "events": data.get("events", []),
            "source": "NASA EONET",
            "updated_at": datetime.now(timezone.utc).isoformat()
        })

    except requests.RequestException as error:
        return error_response(
            f"Disaster service unavailable: {error}",
            503
        )


# =========================================
# EMERGENCY HELP - OPENSTREETMAP
# =========================================

OVERPASS_SERVERS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter"
]


@app.route("/api/emergency")
def emergency():

    latitude, longitude = get_coordinates()

    if latitude is None:
        return error_response(
            "Valid latitude and longitude are required.",
            400
        )

    radius = 10000

    query = f"""
    [out:json][timeout:25];

    (
      node["amenity"~"hospital|clinic|fire_station"]
      (around:{radius},{latitude},{longitude});

      way["amenity"~"hospital|clinic|fire_station"]
      (around:{radius},{latitude},{longitude});

      relation["amenity"~"hospital|clinic|fire_station"]
      (around:{radius},{latitude},{longitude});
    );

    out center tags;
    """

    last_error = "Emergency service is temporarily unavailable."

    for server in OVERPASS_SERVERS:

        try:
            response = SESSION.post(
                server,
                data={"data": query},
                timeout=35
            )

            response.raise_for_status()

            data = response.json()

            return jsonify({
                "success": True,
                "elements": data.get("elements", []),
                "source": "OpenStreetMap Overpass",
                "search_radius_meters": radius,
                "updated_at": datetime.now(timezone.utc).isoformat()
            })

        except (
            requests.RequestException,
            ValueError
        ) as error:

            last_error = str(error)
            continue

    return error_response(
        "Emergency location service is temporarily busy. "
        "Please try again later. " + last_error,
        503
    )


# =========================================
# API SOURCE INFORMATION
# =========================================

@app.route("/api/sources")
def sources():

    return jsonify({
        "success": True,
        "sources": [
            {
                "name": "Open-Meteo",
                "purpose": "Weather and forecast",
                "url": "https://open-meteo.com/"
            },
            {
                "name": "USGS",
                "purpose": "Earthquake information",
                "url": "https://earthquake.usgs.gov/"
            },
            {
                "name": "NASA EONET",
                "purpose": "Natural disaster events",
                "url": "https://eonet.gsfc.nasa.gov/"
            },
            {
                "name": "OpenStreetMap",
                "purpose": "Emergency locations and map data",
                "url": "https://www.openstreetmap.org/"
            }
        ],
        "note": (
            "These are configured data sources. "
            "This endpoint does not verify their live availability."
        ),
        "updated_at": datetime.now(timezone.utc).isoformat()
    })


# =========================================
# ERROR HANDLERS
# =========================================

@app.errorhandler(404)
def page_not_found(error):

    if request.path.startswith("/api/"):
        return error_response(
            "API endpoint not found.",
            404
        )

    return "Page not found.", 404


@app.errorhandler(500)
def internal_error(error):

    if request.path.startswith("/api/"):
        return error_response(
            "Internal server error.",
            500
        )

    return "Internal server error.", 500


# =========================================
# START SERVER
# =========================================

if __name__ == "__main__":

    app.run(
        host="0.0.0.0",
        port=PORT,
        debug=os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    )