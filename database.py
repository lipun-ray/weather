
import os

POSTGRES_PATH = r"C:\Program Files\PostgreSQL\19\bin"

# Make PostgreSQL libraries available to Python
os.environ["PATH"] = POSTGRES_PATH + os.pathsep + os.environ["PATH"]
os.environ["PSYCOPG_IMPL"] = "python"


import psycopg
def get_db_connection():
    conn=psycopg.connect(
        host="localhost",
        port=5432,
        dbname="weather_app",
        user="postgres",
        password="lipun123"
    )
    return conn