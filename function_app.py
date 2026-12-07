import json
from pathlib import Path

import azure.functions as func
import pandas as pd


app = func.FunctionApp(http_auth_level=func.AuthLevel.ANONYMOUS)
DATA_PATH = Path(__file__).with_name("movies.csv")
REQUIRED_COLUMNS = ["movie_id", "title", "genre", "rating", "release_year", "description"]


def load_movies():
    """Load and validate the catalogue for each request so CSV edits are picked up."""
    movies = pd.read_csv(DATA_PATH)
    missing_columns = [column for column in REQUIRED_COLUMNS if column not in movies.columns]
    if missing_columns:
        raise ValueError(f"The CSV is missing required columns: {', '.join(missing_columns)}")
    if movies.empty or movies[REQUIRED_COLUMNS].isna().any().any():
        raise ValueError("The movie catalogue is empty or contains missing values.")

    movies = movies[REQUIRED_COLUMNS].copy()
    for column in ("title", "genre", "description"):
        movies[column] = movies[column].astype(str).str.strip()
    movies["rating"] = pd.to_numeric(movies["rating"], errors="raise")
    movies["release_year"] = pd.to_numeric(movies["release_year"], errors="raise").astype(int)
    movies["movie_id"] = pd.to_numeric(movies["movie_id"], errors="raise").astype(int)
    if (movies[["title", "genre", "description"]] == "").any().any():
        raise ValueError("The movie catalogue contains blank text values.")
    return movies


def movie_records(movies):
    return [
        {
            "movie_id": int(row.movie_id),
            "title": row.title,
            "genre": row.genre,
            "rating": float(row.rating),
            "release_year": int(row.release_year),
            "description": row.description,
        }
        for row in movies.itertuples(index=False)
    ]


def json_response(data, status_code=200):
    return func.HttpResponse(
        json.dumps(data, ensure_ascii=False),
        status_code=status_code,
        mimetype="application/json",
    )


def catalogue_error():
    return json_response({"error": "The movie catalogue could not be loaded. Check movies.csv."}, 500)


@app.route(route="genres", methods=["GET"])
def get_genres(req: func.HttpRequest) -> func.HttpResponse:
    try:
        genres = sorted(load_movies()["genre"].unique().tolist(), key=str.casefold)
        return json_response(genres)
    except (OSError, ValueError, pd.errors.ParserError):
        return catalogue_error()


@app.route(route="recommendations", methods=["GET"])
def get_recommendations(req: func.HttpRequest) -> func.HttpResponse:
    genre = (req.params.get("genre") or "").strip()
    if not genre:
        return json_response({"error": "Please provide a genre query parameter."}, 400)

    try:
        movies = load_movies()
        available_genres = movies["genre"].unique().tolist()
        matching_genre = next((item for item in available_genres if item.casefold() == genre.casefold()), None)
        if matching_genre is None:
            return json_response(
                {"error": f"Unknown genre: {genre}.", "available_genres": sorted(available_genres, key=str.casefold)},
                400,
            )
        results = movies[movies["genre"] == matching_genre].sort_values(
            ["rating", "title"], ascending=[False, True]
        )
        return json_response(movie_records(results))
    except (OSError, ValueError, pd.errors.ParserError):
        return catalogue_error()


@app.route(route="search", methods=["GET"])
def search_movies(req: func.HttpRequest) -> func.HttpResponse:
    title = (req.params.get("title") or "").strip()
    if not title:
        return json_response({"error": "Please provide a title query parameter."}, 400)

    try:
        movies = load_movies()
        results = movies[movies["title"].str.contains(title, case=False, regex=False)].sort_values(
            ["rating", "title"], ascending=[False, True]
        )
        return json_response(movie_records(results))
    except (OSError, ValueError, pd.errors.ParserError):
        return catalogue_error()


@app.route(route="random", methods=["GET"])
def random_movie(req: func.HttpRequest) -> func.HttpResponse:
    try:
        movies = load_movies()
        if movies.empty:
            return json_response({"error": "There are no movies in the catalogue."}, 404)
        return json_response(movie_records(movies.sample(n=1)))
    except (OSError, ValueError, pd.errors.ParserError):
        return catalogue_error()


@app.route(route="stats", methods=["GET"])
def catalogue_stats(req: func.HttpRequest) -> func.HttpResponse:
    try:
        return json_response({"total_movies": int(len(load_movies()))})
    except (OSError, ValueError, pd.errors.ParserError):
        return catalogue_error()