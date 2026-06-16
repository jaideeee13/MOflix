Project Overview

MOflix is a responsive anime discovery web application that allows users to search, explore, and save anime titles using real-time data from the Jikan API (MyAnimeList API Wrapper).

The application provides multiple discovery methods including:

Anime title search
Mood-based recommendations
Personality-based recommendations
Genre filtering
Trending anime browsing
Watchlist management
Recently viewed history
Random anime generator

The project was developed as an IPT101 Final Project to demonstrate API integration using HTML, CSS, and JavaScript.

API Used
Jikan API

API Name: Jikan REST API

Description:
Jikan is a public REST API that provides access to MyAnimeList data including anime titles, ratings, genres, studios, episodes, synopses, rankings, and more.

Base URL:

https://api.jikan.moe/v4

Examples Used:

Get Trending Anime

https://api.jikan.moe/v4/top/anime

Search Anime

https://api.jikan.moe/v4/anime?q=naruto

Random Anime

https://api.jikan.moe/v4/random/anime

Benefits:

Free to use
No API key required
Large anime database
Real-time data retrieval



How to Run the Project
Download all project files.

Files:

index.html
style.css
app.js
Place all files in the same folder.
Open index.html in any modern browser.

Recommended Browsers:

Google Chrome
Microsoft Edge
Mozilla Firefox
Internet connection is required because anime information is fetched from the Jikan API.
Features
Search Anime

Users can search anime titles using the search bar.

Mood Recommendation

Users can discover anime based on moods:

Happy
Sad
Thrilling
Epic
Romance
Sci-Fi
Personality Matching

Users select personality traits and receive anime recommendations based on predefined mappings.

Trending Anime

Displays currently popular anime titles.

Genre Filtering

Users can browse anime by genre categories.

Watchlist

Allows users to save favorite anime for future viewing.

Recently Viewed

Tracks recently opened anime details.

Random Anime Roulette

Generates a random anime recommendation.

Pagination

Supports navigation through multiple result pages.

Grid/List View

Users can switch between grid view and list view.




Major JavaScript Functions
loadPersisted()

Loads saved watchlist and recently viewed data from LocalStorage.

Purpose:
Restore user data after page refresh.

savePersisted()

Saves watchlist and recently viewed data into LocalStorage.

Purpose:
Maintain data persistence.

setupEventListeners()

Registers all button clicks, searches, sorting, modal actions, and navigation events.

Purpose:
Control application interactivity.

triggerSearch()

Handles search execution.

Purpose:
Search anime titles or mood-based recommendations.

runPersonalityQuiz()

Processes personality selections and generates anime recommendations.

Purpose:
Provide personalized anime suggestions.

roulette()

Fetches a random anime from the API.

Purpose:
Random anime discovery.

fetchTrending()

Retrieves trending anime.

Endpoint Used:

/top/anime

Purpose:
Display popular anime.

fetchSearch(query)

Searches anime titles.

Endpoint Used:

/anime?q=

Purpose:
Display search results.

fetchByGenre()

Retrieves anime based on selected genres.

Purpose:
Genre recommendation system.

fetchAnime(url)

Universal API request handler.

Responsibilities:

Send API requests
Handle errors
Parse JSON data
Render results

Purpose:
Centralized API communication.

renderGrid()

Displays anime cards in the main content area.

Purpose:
Visual presentation of anime data.

renderWatchlist()

Displays saved watchlist items.

Purpose:
Manage favorite anime.

openModal()

Opens anime detail modal.

Displays:

Synopsis
Studio
Rating
Genres
Episodes
Airing information

Purpose:
Detailed anime information.

closeModal()

Closes the anime details modal.

Purpose:
User interface control.

toggleWatchlist()

Adds or removes anime from watchlist.

Purpose:
Favorite management.

updateWatchlistBadge()

Updates watchlist count indicator.

Purpose:
Real-time UI updates.

addToRecent()

Adds anime to recently viewed list.

Purpose:
History tracking.

renderRecentlyViewed()

Displays recently viewed anime.

Purpose:
Quick access to previous selections.

fetchAndOpenModal()

Retrieves detailed anime information using anime ID.

Purpose:
Open complete anime details.

updatePagination()

Updates pagination controls.

Purpose:
Navigate between pages.

changePage()

Moves to next or previous page.

Purpose:
Page navigation.

Challenges Encountered
API Rate Limits

Challenge:
The Jikan API occasionally limits requests when too many searches occur rapidly.

Solution:
Implemented controlled API calls and retry mechanisms.

Data Persistence

Challenge:
Watchlist data was lost after page refresh.

Solution:
Used LocalStorage to save user data.

Responsive Layout

Challenge:
Maintaining usability across desktop and mobile devices.

Solution:
Implemented responsive CSS layouts and collapsible sidebar navigation.

Error Handling

Challenge:
API failures could leave the interface blank.

Solution:
Created loading states, error states, retry buttons, and empty result views.

Conclusion

MOflix successfully demonstrates API integration using JavaScript and the Jikan API. The application provides an engaging anime discovery experience through search, recommendations, watchlists, personality matching, and real-time anime data retrieval.