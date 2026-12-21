
import os
import requests
from dotenv import load_dotenv
from flask import Flask, jsonify, request, render_template
from database import get_db_connection

app = Flask(__name__)

load_dotenv()

weather_api_key = os.getenv("WEATHER_API_KEY")


# Home page
@app.route("/")
def home():
    return render_template("index.html")


@app.route("/saved-cities")
def saved_cities():
    return render_template("saved_cities.html")


@app.route("/history")
def history():
    return render_template("history.html")


@app.route("/about")
def about():
    return render_template("about.html")


# Weather API

@app.route("/api/weather", methods=["GET"])
def api_weather():

    city = request.args.get("city")
    lat = request.args.get("lat")
    lon = request.args.get("lon")

    # Validate input
    if not city and (lat is None or lon is None):
        return jsonify({
            "error": "City or location coordinates are required"
        }), 400

    try:
        # Prepare API parameters
        if city:
            params = {
                "q": city,
                "appid": weather_api_key,
                "units": "metric"
            }
        else:
            params = {
                "lat": lat,
                "lon": lon,
                "appid": weather_api_key,
                "units": "metric"
            }

        response = requests.get(
            "https://api.openweathermap.org/data/2.5/weather",
            params=params,
            timeout=10
        )

        error_messages = {
            400: "Invalid request",
            401: "Invalid API key",
            404: "City not found",
            429: "API request limit exceeded"
        }

        if response.status_code in error_messages:
            return jsonify({
                "error": error_messages[response.status_code]
            }), response.status_code

        response.raise_for_status()

        weather_data = response.json()

        # Get city name from coordinates if necessary
        if not city:
            city = weather_data["name"]

        # Save successful search in database
        conn = get_db_connection()
        cur = conn.cursor()

        cur.execute("""
            INSERT INTO search_history (city_name)
            VALUES (%s)
        """, (city,))

        conn.commit()

        cur.close()
        conn.close()

        return jsonify(weather_data)

    except requests.exceptions.HTTPError:
        return jsonify({
            "error": "Weather service returned an HTTP error"
        }), 502

    except requests.exceptions.RequestException:
        return jsonify({
            "error": "Unable to connect to weather service"
        }), 503

@app.route("/api/history", methods=["GET"])
def api_history():
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        SELECT search_id, city_name, searched_at
        FROM search_history
        ORDER BY searched_at DESC
    """)

    history_data = cur.fetchall()

    cur.close()
    conn.close()

    return jsonify(history_data)


@app.route("/api/saved-cities", methods=["GET"])
def api_saved_cities():
    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        SELECT id, city_name, created_at
        FROM saved_cities
        ORDER BY created_at DESC
    """)

    saved_cities_data = cur.fetchall()

    cur.close()
    conn.close()

    return jsonify(saved_cities_data)

@app.route("/api/forecast", methods=["GET"])
def api_forecast():
    city = request.args.get("city")

    if not city:
        return jsonify({"error": "Please enter a city name"}), 400

    try:
        response = requests.get(
            "https://api.openweathermap.org/data/2.5/forecast",
            params={
                "q": city,
                "appid": weather_api_key,
                "units": "metric"
            },
            timeout=10
        )

        error_messages = {
            400: "Invalid request",
            401: "Invalid API key",
            404: "City not found",
            429: "API request limit exceeded"
        }

        if response.status_code in error_messages:
            return jsonify({
                "error": error_messages[response.status_code]
            }), response.status_code

        response.raise_for_status()

        forecast_data = response.json()

        return jsonify(forecast_data)

    except requests.exceptions.HTTPError:
        return jsonify({
            "error": "Weather service returned an HTTP error"
        }), 502

    except requests.exceptions.RequestException:
        return jsonify({
            "error": "Unable to connect to weather service"
        }), 503

    

@app.route("/api/saved-cities", methods=["POST"])
def add_saved_city():
    data = request.get_json()

    city = data.get("city_name", "").strip()

    if not city:
        return jsonify({"error": "City name is required"}), 400

    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        SELECT id FROM saved_cities
        WHERE LOWER(city_name) = LOWER(%s)
    """, (city,))

    existing_city = cur.fetchone()

    if existing_city:
        cur.close()
        conn.close()
        return jsonify({"error": "City is already saved"}), 409

    cur.execute("""
        INSERT INTO saved_cities (city_name)
        VALUES (%s)
    """, (city,))

    conn.commit()

    cur.close()
    conn.close()

    return jsonify({"message": f"{city} saved successfully"})




@app.route("/api/saved-cities/<int:city_id>", methods=["DELETE"])
def delete_saved_city(city_id):

    conn = get_db_connection()
    cur = conn.cursor()

    cur.execute("""
        DELETE FROM saved_cities
        WHERE id = %s
    """, (city_id,))

    if cur.rowcount == 0:
        cur.close()
        conn.close()
        return jsonify({"error": "City not found"}), 404

    conn.commit()

    cur.close()
    conn.close()

    return jsonify({"message": "City deleted successfully"}), 200


if __name__ == "__main__":
    app.run(debug=True)
