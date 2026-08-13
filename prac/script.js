// ============================================
// SAJHA — Vanilla JavaScript
// ============================================

const defaultPlaylist = [
    {
        title: "Timro Yaad",
        artist: "Purna Rai",
        videoId: "YOUR_VIDEO_ID_HERE",
        cover: ""
    }
];

const photos = Array.from({ length: 20 }, (_, index) => {
    const number = String(index + 1).padStart(2, "0");

    const locations = [
        "KATHMANDU, NEPAL",
        "PATAN, NEPAL",
        "BHAKTAPUR, NEPAL",
        "POKHARA, NEPAL",
        "ILAM, NEPAL",
        "BANDIPUR, NEPAL",
        "KATHMANDU, NEPAL",
        "DHARAN, NEPAL",
        "PANCHTHAR, NEPAL",
        "LALITPUR, NEPAL",
        "MUSTANG, NEPAL",
        "KASKI, NEPAL",
        "BHAKTAPUR, NEPAL",
        "KATHMANDU, NEPAL",
        "ILAM, NEPAL",
        "POKHARA, NEPAL",
        "DHANKUTA, NEPAL",
        "KATHMANDU, NEPAL",
        "LALITPUR, NEPAL",
        "NEPAL, REMEMBERED"
    ];

    return {
        image: `images/nepal-${number}.jpg`,
        location: locations[index]
    };
});

// ---------- State ----------

let playlist = loadPlaylist();
let currentSongIndex = 0;
let currentPhotoIndex = 0;
let loopEnabled = localStorage.getItem("sajhaLoop") === "true";
let cafeName = localStorage.getItem("sajhaCafeName") || "SAJHA";
let player = null;
let playerReady = false;

// ---------- DOM ----------

const heroPhoto = document.getElementById("heroPhoto");
const photoCounter = document.getElementById("photoCounter");
const photoLocation = document.getElementById("photoLocation");

const songCover = document.getElementById("songCover");
const songTitle = document.getElementById("songTitle");
const songArtist = document.getElementById("songArtist");
const playButton = document.getElementById("playButton");
const loopButton = document.getElementById("loopButton");
const playerMessage = document.getElementById("playerMessage");
const playlistElement = document.getElementById("playlist");
const trackCount = document.getElementById("trackCount");

const cafeModal = document.getElementById("cafeModal");
const songModal = document.getElementById("songModal");

// ---------- Local Storage ----------

function loadPlaylist() {
    const saved = localStorage.getItem("sajhaPlaylist");

    if (!saved) {
        return defaultPlaylist;
    }

    try {
        const parsed = JSON.parse(saved);
        return Array.isArray(parsed) && parsed.length ? parsed : defaultPlaylist;
    } catch (error) {
        return defaultPlaylist;
    }
}

function savePlaylist() {
    localStorage.setItem("sajhaPlaylist", JSON.stringify(playlist));
}

function saveLoopSetting() {
    localStorage.setItem("sajhaLoop", loopEnabled);
}

function saveCafeName() {
    localStorage.setItem("sajhaCafeName", cafeName);
}

// ---------- YouTube API ----------

window.onYouTubeIframeAPIReady = function () {
    const currentSong = playlist[currentSongIndex];

    const playerOptions = {
        height: "180",
        width: "320",
        videoId: validVideoId(currentSong?.videoId) ? currentSong.videoId : "",
        playerVars: {
            autoplay: 0,
            controls: 0,
            playsinline: 1,
            rel: 0,
            modestbranding: 1
        },
        events: {
            onReady: onPlayerReady,
            onStateChange: onPlayerStateChange,
            onError: onPlayerError
        }
    };

    // Only use origin on http/https.
    // Do not use window.location.origin for file:// development.
    if (
        window.location.protocol === "http:" ||
        window.location.protocol === "https:"
    ) {
        playerOptions.playerVars.origin = window.location.origin;
    }

    player = new YT.Player("youtubePlayer", playerOptions);
};

function onPlayerReady() {
    playerReady = true;
    updatePlayerInterface();
}

function onPlayerStateChange(event) {
    if (event.data === YT.PlayerState.PLAYING) {
        playButton.textContent = "PAUSE";
        setReelsPlaying(true);
        playerMessage.textContent = "";
    }

    if (event.data === YT.PlayerState.PAUSED) {
        playButton.textContent = "PLAY";
        setReelsPlaying(false);
    }

    if (event.data === YT.PlayerState.ENDED) {
        setReelsPlaying(false);

        if (loopEnabled) {
            player.seekTo(0, true);
            player.playVideo();
        } else {
            playNextSong();
        }
    }
}

function onPlayerError(event) {
    setReelsPlaying(false);
    playButton.textContent = "PLAY";

    const errors = [2, 5, 100, 101, 150];

    if (errors.includes(event.data)) {
        playerMessage.textContent =
            "This song cannot be embedded. Try another song.";
    } else {
        playerMessage.textContent =
            "Something went wrong with this song.";
    }
}

// ---------- Playback ----------

function playCurrentSong() {
    if (!playerReady || !player) {
        playerMessage.textContent = "Music player is still loading.";
        return;
    }

    const song = playlist[currentSongIndex];

    if (!validVideoId(song.videoId)) {
        playerMessage.textContent =
            "Add a real YouTube song to start playing.";
        return;
    }

    playerMessage.textContent = "";

    player.loadVideoById({
        videoId: song.videoId,
        startSeconds: 0
    });

    // Explicit user action calls playVideo.
    player.playVideo();
}

function togglePlay() {
    if (!playerReady || !player) {
        playerMessage.textContent = "Music player is still loading.";
        return;
    }

    const state = player.getPlayerState();

    if (state === YT.PlayerState.PLAYING) {
        player.pauseVideo();
    } else {
        const song = playlist[currentSongIndex];

        if (!validVideoId(song.videoId)) {
            playerMessage.textContent =
                "Add a real YouTube song to start playing.";
            return;
        }

        player.playVideo();
    }
}

function playNextSong() {
    currentSongIndex = (currentSongIndex + 1) % playlist.length;
    updatePlayerInterface();

    if (playerReady && validVideoId(playlist[currentSongIndex].videoId)) {
        player.loadVideoById({
            videoId: playlist[currentSongIndex].videoId,
            startSeconds: 0
        });
        player.playVideo();
    }
}

function playPreviousSong() {
    currentSongIndex =
        (currentSongIndex - 1 + playlist.length) % playlist.length;

    updatePlayerInterface();

    if (playerReady && validVideoId(playlist[currentSongIndex].videoId)) {
        player.loadVideoById({
            videoId: playlist[currentSongIndex].videoId,
            startSeconds: 0
        });
        player.playVideo();
    }
}

// ---------- Player UI ----------

function updatePlayerInterface() {
    const song = playlist[currentSongIndex];

    songTitle.textContent = song.title || "Untitled";
    songArtist.textContent = song.artist || "Unknown artist";

    songCover.src = song.cover || getYouTubeCover(song.videoId);
    songCover.onerror = function () {
        this.src = createFallbackCover();
    };

    loopButton.textContent = loopEnabled ? "LOOP ON" : "LOOP OFF";

    renderPlaylist();
}

function setReelsPlaying(isPlaying) {
    const reels = document.querySelector(".reels");

    if (isPlaying) {
        reels.classList.add("playing");
    } else {
        reels.classList.remove("playing");
    }
}

// ---------- Playlist ----------

function renderPlaylist() {
    playlistElement.innerHTML = "";

    trackCount.textContent =
        String(playlist.length).padStart(2, "0") +
        (playlist.length === 1 ? " TRACK" : " TRACKS");

    playlist.forEach((song, index) => {
        const row = document.createElement("div");
        row.className = "playlist-row";

        if (index === currentSongIndex) {
            row.classList.add("active");
        }

        const number = document.createElement("span");
        number.className = "track-number";
        number.textContent = String(index + 1).padStart(2, "0");

        const cover = document.createElement("img");
        cover.className = "track-cover";
        cover.src = song.cover || getYouTubeCover(song.videoId);
        cover.alt = `${song.title} cover`;
        cover.onerror = function () {
            this.src = createFallbackCover();
        };

        const info = document.createElement("div");

        const title = document.createElement("div");
        title.className = "track-title";
        title.textContent = song.title || "Untitled";

        const artist = document.createElement("div");
        artist.className = "track-artist";
        artist.textContent = song.artist || "Unknown artist";

        info.appendChild(title);
        info.appendChild(artist);

        const remove = document.createElement("button");
        remove.className = "remove-track";
        remove.textContent = "REMOVE";
        remove.title = "Remove this song";

        remove.addEventListener("click", function (event) {
            event.stopPropagation();
            removeSong(index);
        });

        row.appendChild(number);
        row.appendChild(cover);
        row.appendChild(info);
        row.appendChild(remove);

        row.addEventListener("click", function () {
            currentSongIndex = index;
            updatePlayerInterface();

            if (playerReady && validVideoId(song.videoId)) {
                player.loadVideoById({
                    videoId: song.videoId,
                    startSeconds: 0
                });
                player.playVideo();
            }
        });

        playlistElement.appendChild(row);
    });
}

function removeSong(index) {
    if (playlist.length === 1) {
        playerMessage.textContent = "Keep at least one song in the playlist.";
        return;
    }

    playlist.splice(index, 1);

    if (currentSongIndex >= playlist.length) {
        currentSongIndex = playlist.length - 1;
    }

    savePlaylist();
    updatePlayerInterface();
}

// ---------- Add Song ----------

function addSong() {
    const url = document.getElementById("youtubeUrl").value.trim();
    const title = document.getElementById("songName").value.trim();
    const artist = document.getElementById("artistName").value.trim();
    const message = document.getElementById("songFormMessage");

    const videoId = extractYouTubeId(url);

    if (!videoId) {
        message.textContent = "Please enter a valid YouTube URL.";
        return;
    }

    if (!title) {
        message.textContent = "Please enter a song title.";
        return;
    }

    if (!artist) {
        message.textContent = "Please enter the artist name.";
        return;
    }

    const song = {
        title: title,
        artist: artist,
        videoId: videoId,
        cover: getYouTubeCover(videoId)
    };

    playlist.push(song);
    savePlaylist();

    currentSongIndex = playlist.length - 1;

    updatePlayerInterface();
    closeModal(songModal);

    document.getElementById("youtubeUrl").value = "";
    document.getElementById("songName").value = "";
    document.getElementById("artistName").value = "";
    message.textContent = "";
}

function extractYouTubeId(url) {
    try {
        const parsed = new URL(url);

        if (parsed.hostname.includes("youtube.com")) {
            if (parsed.pathname === "/watch") {
                return parsed.searchParams.get("v");
            }

            if (parsed.pathname.startsWith("/shorts/")) {
                return parsed.pathname.split("/")[2];
            }

            if (parsed.pathname.startsWith("/embed/")) {
                return parsed.pathname.split("/")[2];
            }
        }

        if (parsed.hostname === "youtu.be") {
            return parsed.pathname.substring(1).split("/")[0];
        }
    } catch (error) {
        return null;
    }

    return null;
}

function validVideoId(videoId) {
    return (
        typeof videoId === "string" &&
        /^[A-Za-z0-9_-]{6,20}$/.test(videoId) &&
        videoId !== "YOUR_VIDEO_ID_HERE"
    );
}

function getYouTubeCover(videoId) {
    if (!validVideoId(videoId)) {
        return createFallbackCover();
    }

    return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

function createFallbackCover() {
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">
            <rect width="200" height="200" fill="#b9aa91"/>
            <text x="100" y="105" text-anchor="middle"
                font-family="Georgia" font-size="28" fill="#302820">SAJHA</text>
        </svg>
    `);
}

// ---------- Photos ----------

function showPhoto(index) {
    currentPhotoIndex =
        (index + photos.length) % photos.length;

    const photo = photos[currentPhotoIndex];

    heroPhoto.classList.add("fade");

    setTimeout(() => {
        heroPhoto.style.backgroundImage = `url("${photo.image}")`;
        photoLocation.textContent = photo.location;
        photoCounter.textContent =
            `${String(currentPhotoIndex + 1).padStart(2, "0")} / 20`;

        heroPhoto.classList.remove("fade");
    }, 220);
}

// ---------- Café Name ----------

function updateCafeName() {
    document.getElementById("heroTitle").textContent = cafeName;
    document.getElementById("footerCafeName").textContent =
        cafeName === "SAJHA" ? "YOUR CAFÉ" : cafeName.toUpperCase();
}

function saveCafe() {
    const input = document.getElementById("cafeName");
    const value = input.value.trim();

    if (!value) {
        cafeName = "SAJHA";
    } else {
        cafeName = value;
    }

    saveCafeName();
    updateCafeName();
    closeModal(cafeModal);
}

// ---------- Modals ----------

function openModal(modal) {
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
}

function closeModal(modal) {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
}

document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => {
        const modal = document.getElementById(button.dataset.close);
        closeModal(modal);
    });
});

[cafeModal, songModal].forEach(modal => {
    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeModal(modal);
        }
    });
});

// ---------- Event Listeners ----------

playButton.addEventListener("click", togglePlay);

document.getElementById("nextSong").addEventListener("click", playNextSong);
document.getElementById("prevSong").addEventListener("click", playPreviousSong);

loopButton.addEventListener("click", () => {
    loopEnabled = !loopEnabled;
    saveLoopSetting();
    loopButton.textContent = loopEnabled ? "LOOP ON" : "LOOP OFF";
});

document.getElementById("nextPhoto").addEventListener("click", () => {
    showPhoto(currentPhotoIndex + 1);
});

document.getElementById("previousPhoto").addEventListener("click", () => {
    showPhoto(currentPhotoIndex - 1);
});

document.getElementById("cafeButton").addEventListener("click", () => {
    document.getElementById("cafeName").value =
        cafeName === "SAJHA" ? "" : cafeName;

    openModal(cafeModal);
});

document.getElementById("saveCafe").addEventListener("click", saveCafe);

document.getElementById("addSongButton").addEventListener("click", () => {
    openModal(songModal);
});

document.getElementById("addSongSubmit").addEventListener("click", addSong);

// Enter key works in modal inputs.
document.getElementById("youtubeUrl").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        addSong();
    }
});

document.getElementById("cafeName").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        saveCafe();
    }
});

// ---------- Start ----------

function init() {
    updateCafeName();
    updatePlayerInterface();

    // Initial photo.
    heroPhoto.style.backgroundImage = `url("${photos[0].image}")`;

    // Keep the user's saved loop state.
    loopButton.textContent = loopEnabled ? "LOOP ON" : "LOOP OFF";
}

init();
// ==========================================
// PHOTO GALLERY
// ==========================================

const photoGallery = document.getElementById("photoGallery");

for (let i = 1; i <= 20; i++) {
    const number = String(i).padStart(2, "0");

    const item = document.createElement("div");
    item.className = "gallery-item";

    // Make every 6th photograph larger
    if (i === 1 || i === 6 || i === 12 || i === 18) {
        item.classList.add("large");
    }

    item.innerHTML = `
        <img
            src="images/nepal-${number}.jpg"
            alt="Nepal photograph ${i}"
            loading="lazy"
        >
    `;

    photoGallery.appendChild(item);
}