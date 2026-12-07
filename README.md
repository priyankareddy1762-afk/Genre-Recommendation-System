# Genre-Based Recommendation System from a Catalogue of Titles

## Introduction

This beginner-friendly assignment project recommends movies from a CSV catalogue. It uses a Python Azure Functions HTTP API for data operations and a small HTML, CSS, and JavaScript page for users. It is an Azure Functions project, not a Flask or Django web server.

## Problem Statement and Objectives

Finding a film in a large catalogue can take time. This application lets a user browse by genre, search titles, or request a random pick. Its objectives are to process catalogue data with Pandas, return useful JSON from HTTP endpoints, and provide a straightforward interface that can be hosted independently from the API.

## Technologies Used

- Python and Azure Functions Python programming model v2
- Pandas for loading, validating, filtering, and sorting CSV data
- HTML, CSS, and browser JavaScript Fetch API
- Azure Functions Core Tools for local development and Azure Functions for deployment

## Dataset

`movies.csv` contains 150 movie records. Its columns are `movie_id`, `title`, `genre`, `rating`, `release_year`, and `description`. It includes Action, Adventure, Animation, Comedy, Drama, Horror, Mystery, Romance, Sci-Fi, and Thriller. Titles are real films; ratings are sensible sample values for this assignment, not a live or authoritative ratings feed. The file is read when each request runs, so updates to the CSV are reflected without hardcoded recommendations.

## System Architecture

1. The browser loads `static/index.html`, `style.css`, and `script.js` from any static web host.
2. JavaScript sends HTTP GET requests to the Azure Functions API.
3. `function_app.py` reads and validates `movies.csv` using Pandas, then returns JSON.
4. The page renders the returned catalogue records as movie cards.

The interface reads its API base URL from the `apiBaseUrl` query parameter, the `api-base-url` HTML meta tag, or `window.RECOMMENDER_API_BASE_URL`. When served over HTTP(S) from the same origin as the API it can use that origin automatically. For a separately hosted page, configure the API base URL as described below. No production URL is hardcoded in JavaScript.

## Project Files

- `function_app.py`: HTTP routes and Pandas catalogue logic.
- `host.json`: Azure Functions host configuration.
- `local.settings.json`: local-only Functions runtime settings; do not publish secrets here.
- `requirements.txt`: Python packages installed by Azure and local tools.
- `movies.csv`: the movie catalogue deployed with the function code.
- `static/index.html`: page structure and API URL configuration point.
- `static/style.css`: responsive layout and movie-card styling.
- `static/script.js`: API requests, sorting, messages, and rendering.

## API Endpoints

The Azure Functions host adds `/api` by default. Local examples use `http://localhost:7071`; replace that base with your Function App URL in Azure.

| Method and route | Purpose | Successful response |
| --- | --- | --- |
| `GET /api/genres` | Read the CSV and return unique genres | JSON array of strings |
| `GET /api/recommendations?genre=Action` | Match a genre without regard to case | JSON array sorted by rating descending |
| `GET /api/search?title=Inception` | Find titles containing the search text | JSON array of matching movies |
| `GET /api/random` | Return one randomly selected movie | JSON array containing one movie |
| `GET /api/stats` | Return the total catalogue size for the UI | `{"total_movies": 150}` |

Each movie object has `movie_id`, `title`, `genre`, `rating`, `release_year`, and `description`. Missing required query parameters and unknown genres return HTTP 400 with a JSON `error`. A search with no matches returns HTTP 200 and an empty array. A bad or unreadable CSV returns HTTP 500 with a JSON error.

## Recommendation Algorithm

1. Pandas reads `movies.csv` and checks for all required columns and missing values.
2. For recommendations, the requested genre is compared case-insensitively with the CSV genre values.
3. Matching rows are sorted by rating from highest to lowest (then title alphabetically to make ties consistent).
4. Rows are converted into ordinary Python values and serialized as JSON.

Search uses a case-insensitive substring match. The UI can additionally sort the currently displayed results by rating or release year.

## Run Locally

Install Python 3.11 or later, Azure Functions Core Tools v4, and (for the default local storage setting) the Azurite storage emulator. After installing Python, open a fresh terminal so its install directory is available on `PATH`. Open a terminal in this project folder and run:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
func start
```

If PowerShell blocks activation, use `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` for that terminal and activate again. If Azurite is not installed or running, change `AzureWebJobsStorage` in `local.settings.json` to an available storage connection string; HTTP triggers themselves do not require a storage account for their request data.

The Functions host prints the local URL, normally `http://localhost:7071`. Open the static page using a static file server, for example:

```powershell
python -m http.server 8000 --directory static
```

Then browse to `http://localhost:8000/?apiBaseUrl=http%3A%2F%2Flocalhost%3A7071`. The URL parameter is configuration, not a value embedded in the production frontend. Alternatively, set the `api-base-url` meta tag in `static/index.html` while developing.

## Test the API

With `func start` running, use a browser, PowerShell, or curl:

```powershell
Invoke-RestMethod http://localhost:7071/api/genres
Invoke-RestMethod 'http://localhost:7071/api/recommendations?genre=Action'
Invoke-RestMethod 'http://localhost:7071/api/search?title=Inception'
Invoke-RestMethod http://localhost:7071/api/random
Invoke-RestMethod http://localhost:7071/api/stats
```

Check error handling with `http://localhost:7071/api/recommendations` (missing genre), `http://localhost:7071/api/recommendations?genre=Unknown` (invalid genre), and `http://localhost:7071/api/search?title=NoSuchMovie` (empty results). The browser page also exercises genre selection, title search, random selection, rating/year sorting, total count, and empty/error messages.

## Deploy to Azure

1. Sign in to the [Azure portal](https://portal.azure.com/) and create a Function App. Choose the Python runtime, a supported Python version, and a hosting plan/region. Create or select a storage account when prompted.
2. Install Azure Functions Core Tools v4 and Azure CLI, then sign in with `az login`.
3. From this project folder, deploy the function code with `func azure functionapp publish YOUR_FUNCTION_APP_NAME`. The deployment includes `function_app.py`, `host.json`, `requirements.txt`, and `movies.csv`; Azure installs the listed dependencies during deployment.
4. In the Function App overview, copy its default domain, such as `https://YOUR_FUNCTION_APP_NAME.azurewebsites.net`. Test `https://YOUR_FUNCTION_APP_NAME.azurewebsites.net/api/genres` and the other routes. The routes are anonymous for this classroom demonstration; do not use that access level for private data without adding authentication.
5. Host the contents of `static/` on a static web host such as Azure Storage Static Website. Configure that host to serve `index.html` as its default document.
6. On the Function App in Azure Portal, open **API > CORS** (or **CORS** in the Function App settings) and add the exact origin of the static website, including `https://` and excluding any path. Save the setting. The page and API are separate origins, so CORS must allow the page's origin.
7. Configure the static page to use the deployed API. For a quick demonstration, open the static site's URL with `?apiBaseUrl=https%3A%2F%2FYOUR_FUNCTION_APP_NAME.azurewebsites.net`. For a lasting setup, set the `api-base-url` meta tag in `static/index.html` to `https://YOUR_FUNCTION_APP_NAME.azurewebsites.net` before uploading the static files. This is a public endpoint URL, not a secret.

Deployment completes only after publishing succeeds and the public API URL returns valid JSON. Hosting the static files is a separate step from deploying the Function App.

## Testing and Results

The expected catalogue has 150 non-empty records across 10 genres. Genre recommendations are dynamically read from the CSV and sorted by descending rating. Search returns partial, case-insensitive title matches; random returns one catalogue record. Invalid or missing genre/title parameters produce JSON errors, while searches with no matches produce an empty JSON array. Use the local API commands above and the UI workflows to verify these results before the assignment demonstration.