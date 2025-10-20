const MAX_RESULTS = 3;

const isLocalhost = window.location.hostname === 'localhost';
const apiKey = isLocalhost
  ? ''   // from environment.local.ts or just for dev
  : (process?.env?.TMDB_API_KEY ?? '');

let tmdbGenres = {
  12: 'Adventure', 14: 'Fantasy', 16: 'Animation', 18: 'Drama', 27: 'Horror', 28: 'Action', 35: 'Comedy', 36: 'History', 37: 'Western', 53: 'Thriller', 80: 'Crime', 99: 'Documentary', 878: 'Science Fiction', 9648: 'Mystery', 10402: 'Music', 10749: 'Romance', 10751: 'Family', 10752: 'War', 10770: 'TV Movie'
};

// // Use this to update the list genres genres ids to names object above 
// fetch(`https://api.themoviedb.org/3/genre/movie/list?api_key=${apiKey}&language=en-US`)
//   .then(response => response.json())
//   .then(data => {
//     tmdbGenres = Object.fromEntries(data.genres.map(g => [g.id, g.name]));
//   })
//   .catch(error => console.error('Error fetching genres data:', error));


document.addEventListener('mousedown', function (event) {
  const searchWrap = document.querySelector('.search-wrap');
  const searchResults = document.querySelector('.search-results');
  const searchInput = document.querySelector('.search-input');

  if (!searchWrap.contains(event.target)) {
    // Click is outside the search section, hide search results
    searchResults.style.display = 'none';
  } else {
    // Click is inside the search section, show search results
    if (searchInput.value.length >= 1) searchResults.style.display = '';
    else registerInput('');
  }
});

let submitActive = false;
function submitForm(event) {
  // This prevents the default form submission behavior (page refresh)
  event.preventDefault();

  if (submitActive) return;

  // Fetch the value from the input field
  var inputValue = document.getElementsByClassName('search-input')[0].value;

  // Now you can use the fetchmedia function with the inputValue
  if (inputValue === "") return
  else fetchMediaData(inputValue);
}

let timerId;
function registerInput(val) {
  submitActive = false
  clearTimeout(timerId);
  if (val === "")
    document.getElementsByClassName('search-results')[0].style.display = 'none';
  else {
    timerId = setTimeout(function () {
      fetchMediaData(val);
    }, 1250);
  }
}

function fetchMediaData(media) {
  // console.log("Fetching Media");
  submitActive = true;
  clearTimeout(timerId);

  // Fetch media data from the server
  fetch(`https://api.themoviedb.org/3/search/multi?api_key=${apiKey}&language=en-US&query=${media}`)
    .then(response => response.json())
    .then(data => {
      if (!data) {
        return;
      }
      displayResults(data);
    })
    .catch(error => console.error('Error fetching media data:', error));
}


function displayResults(data) {
  // console.log('Displaying Results...');
  if (data.results.length === 0) return;

  const resultsContainer = document.getElementsByClassName('search-results')[0];

  resultsContainer.style.display = '';
  resultsContainer.innerHTML = '';

  var count = MAX_RESULTS;
  const topResults = data.results
    .slice() // make a copy to avoid mutating original
    .sort((a, b) => b.popularity - a.popularity)
    .slice(0, MAX_RESULTS);
  // console.log(topResults);

  topResults.forEach(item => {
    const resultItemdiv = document.createElement('div');
    resultItemdiv.classList.add('search-results-item');

    const searchImg = document.createElement('img');
    searchImg.setAttribute('src', `https://image.tmdb.org/t/p/w500/${item.poster_path}`);
    searchImg.classList.add('search-item-img');

    const searchItem = document.createElement('p');
    searchItem.classList.add('search-item-title');
    const searchItemYear = document.createElement('p');
    searchItemYear.classList.add('search-item-year');

    try {
      resultItemdiv.addEventListener('click', () => {
        resultsContainer.style.display = 'none';
        getMediaInfo(item);
      });
    } catch (error) { console.error(error.message) };

    resultItemdiv.appendChild(searchImg);
    resultItemdiv.appendChild(searchItem);
    resultItemdiv.appendChild(searchItemYear);
    searchItem.innerHTML = item.title ? item.title : item.name;

    searchItemYear.innerHTML = item.release_date ? item.release_date?.slice(0, 4) : item.first_air_date.slice(0, 4);

    resultsContainer.appendChild(resultItemdiv);
  });
}


// number = 0;
async function getMediaInfo(item) {
  // console.log('Displaying Media...');

  const container = document.getElementById('content-container');
  var mediaInfo = item;
  const mediaTitle = mediaInfo.title ? mediaInfo.title : mediaInfo.name;




  // Fetch media data from the server (for imdb)
  // await fetch(`/imdb/media/${item.id}`)
  // 	.then(response => response.json())
  // 	.then(data => {
  // 		mediaInfo = data;
  // 	})
  // 	.catch(error => console.error('Error fetching media data:', error));

  fetch('../media-template.html')
    .then(response => response.text())
    .then(template => {
      const mediaTable = document.createElement('div');
      // mediaTable.setAttribute('id', `content-media-${number}`);
      const breaker = document.createElement('br');
      mediaTable.innerHTML = template;

      // Append the populated template to the document
      container.insertBefore(mediaTable, container.firstChild);
      container.appendChild(breaker);
      handleFooterPosition();

      // use this kind of request to get extra info (like runtime)
      // https://api.themoviedb.org/3/movie/619264?api_key=0d3f399787f474ec36073acba1316761

      const posterImg = document.createElement('img');
      posterImg.setAttribute('src', `https://image.tmdb.org/t/p/w500/${item.poster_path}`);

      document.querySelector('.media-poster').appendChild(posterImg);

      document.querySelector('.tmdb-title').innerHTML = `${mediaTitle}`;
      document.querySelector('.tmdb-year').innerHTML = `${mediaInfo.release_date ? mediaInfo.release_date?.slice(0, 4) : mediaInfo.first_air_date.slice(0, 4)}`;
      document.querySelector('.tmdb-genre').innerHTML = `${mediaInfo.genre_ids.map(id => tmdbGenres[id]).join('\n')}`;
      // document.querySelector('.tmdb-runtime').innerHTML = `${mediaInfo.runtime}`;
      document.querySelector('.tmdb-plot').innerHTML = `${mediaInfo.overview}`;

      document.querySelector('.tmdb-score').innerHTML +=
        `<b>${mediaInfo.vote_average}</b> by ${formatAudienceCount(mediaInfo.vote_count)}`;
      document.querySelector('.tmdb-score').addEventListener('click', function () {
        window.open(mediaInfo.imdb, '_blank');
      });

      // number++;
    })
    .catch(error => {
      console.error('Error fetching template:', error);
    });

  await fetch(`/rottom/media/${mediaInfo.media_type}/${mediaTitle}/${mediaInfo.year}`)
    .then(response => response.json())
    .then(data => {
      document.querySelector('.rottom-score-critic').innerHTML = `${data.tomatometer}`;
      document.querySelector('.rottom-score-audience').innerHTML = `${data.audience_score}`;

      document.querySelector('.rottom-score').addEventListener('click', function () {
        if (data.url) window.open(data.url, '_blank');
        else window.open(`https://www.rottentomatoes.com/search?search=${mediaTitle}`, '_blank');
      });
    })
    .catch(error => console.error('Error fetching media data:', error));
}

const formatAudienceCount = (count) => {
  if (count >= 1000000) {
    return `${(count / 1000000).toFixed(1)}M`;
  } else if (count >= 1000) {
    return `${(count / 1000).toFixed(0)}k`;
  } else {
    return count.toString();
  }
};

function handleFooterPosition() {
  var bodyHeight = document.body.scrollHeight;
  var viewportHeight = window.innerHeight;

  if (bodyHeight > viewportHeight) {
    document.querySelector('.footer-section').style.position = 'relative';
  }
};
document.addEventListener("DOMContentLoaded", handleFooterPosition());