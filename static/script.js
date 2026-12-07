
const apiBaseUrl = getApiBaseUrl();
const genreSelect = document.querySelector("#genre-select");
const genreForm = document.querySelector("#genre-form");
const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const randomButton = document.querySelector("#random-button");
const sortSelect = document.querySelector("#sort-select");
const movieGrid = document.querySelector("#movie-grid");
const statusMessage = document.querySelector("#status-message");
const resultsHeading = document.querySelector("#results-heading");
const movieCount = document.querySelector("#movie-count");
let currentMovies = [];

function getApiBaseUrl() {
  return "https://genre-c8huc5ece3csefhq.centralindia-01.azurewebsites.net";
}

async function requestApi(path) {
  if (!apiBaseUrl) {
    throw new Error("API URL is not configured.");
  }

  const response = await fetch(`${apiBaseUrl}/api/${path}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || `The API returned ${response.status}.`);
  }

  return data;
}

function setStatus(message = "", isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("is-error", isError);
}

function sortMovies(movies) {
  const key = sortSelect.value === "year" ? "release_year" : "rating";

  return [...movies].sort(
    (first, second) =>
      second[key] - first[key] ||
      first.title.localeCompare(second.title)
  );
}

function renderMovies(movies) {
  currentMovies = movies;
  movieGrid.replaceChildren();

  if (movies.length === 0) {
    setStatus("No matching movies were found. Try another genre or title.");
    return;
  }

  setStatus("");

  sortMovies(movies).forEach((movie, index) => {
    const card = document.createElement("article");
    card.className = "movie-card";
    card.style.animationDelay = `${Math.min(index, 8) * 35}ms`;

    const metadata = document.createElement("div");
    metadata.className = "card-meta";

    const genre = document.createElement("span");
    genre.className = "genre-tag";
    genre.textContent = movie.genre;

    const rating = document.createElement("span");
    rating.className = "rating";
    rating.innerHTML = '<span class="rating-star" aria-hidden="true">★</span>';
    rating.append(document.createTextNode(` ${Number(movie.rating).toFixed(1)}`));

    metadata.append(genre, rating);

    const title = document.createElement("h3");
    title.textContent = movie.title;

    const year = document.createElement("p");
    year.className = "movie-year";
    year.textContent = String(movie.release_year);

    const description = document.createElement("p");
    description.className = "movie-description";
    description.textContent = movie.description;

    card.append(metadata, title, year, description);
    movieGrid.append(card);
  });
}

async function loadGenres() {
  try {
    const genres = await requestApi("genres");

    genreSelect.replaceChildren(new Option("Choose a genre", ""));

    genres.forEach((genre) => {
      genreSelect.add(new Option(genre, genre));
    });

    genreSelect.disabled = false;

    const stats = await requestApi("stats");
    movieCount.textContent = `${stats.total_movies} movies in the catalogue`;

    setStatus("Choose a genre, search for a title, or let us pick for you.");
  } catch (error) {
    movieCount.textContent = "Catalogue unavailable";
    setStatus(error.message, true);
  }
}

genreForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const genre = genreSelect.value;
  if (!genre) return;

  resultsHeading.textContent = `${genre} recommendations`;
  setStatus("Finding recommendations...");

  try {
    const movies = await requestApi(
      `recommendations?genre=${encodeURIComponent(genre)}`
    );

    renderMovies(movies);
  } catch (error) {
    movieGrid.replaceChildren();
    setStatus(error.message, true);
  }
});

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const title = searchInput.value.trim();
  if (!title) return;

  resultsHeading.textContent = `Search results for “${title}”`;
  setStatus("Searching the catalogue...");

  try {
    const movies = await requestApi(
      `search?title=${encodeURIComponent(title)}`
    );

    renderMovies(movies);
  } catch (error) {
    movieGrid.replaceChildren();
    setStatus(error.message, true);
  }
});

randomButton.addEventListener("click", async () => {
  resultsHeading.textContent = "Your random pick";
  setStatus("Picking a movie...");

  try {
    renderMovies(await requestApi("random"));
  } catch (error) {
    movieGrid.replaceChildren();
    setStatus(error.message, true);
  }
});

sortSelect.addEventListener("change", () => {
  renderMovies(currentMovies);
});

loadGenres();
