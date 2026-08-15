// Client-side favorites + recently-viewed. Pure localStorage, no backend, no binding.
// Importing this module installs `window.cheatsheetFavorites` and fires
// `cheatsheet:favorites-ready` once it's safe to read — consumers (EntryHeading, the home
// page) may run before or after this executes, so they should not assume load order and
// should re-sync on that event rather than only reading at their own init time.

export interface FavoriteRecord {
	id: string; // "<lang>/<topic>#<anchor>"
	name: string;
	url: string;
}

export interface RecentRecord {
	url: string;
	name: string;
	viewedAt: number;
}

const FAVORITES_KEY = 'cheatsheet-favorites';
const RECENT_KEY = 'cheatsheet-recent';
const RECENT_LIMIT = 8;

function read<T>(key: string): T[] {
	try {
		const raw = localStorage.getItem(key);
		return raw ? (JSON.parse(raw) as T[]) : [];
	} catch {
		return [];
	}
}

function write<T>(key: string, value: T[]) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// localStorage unavailable (private mode, quota) — fail silently, feature is best-effort.
	}
}

function getFavorites(): FavoriteRecord[] {
	return read<FavoriteRecord>(FAVORITES_KEY);
}

function isFavorite(id: string): boolean {
	return getFavorites().some((f) => f.id === id);
}

/** Adds or removes the favorite. Returns true if it is now favorited, false if it was removed. */
function toggle(id: string, meta: { name: string; url: string }): boolean {
	const favorites = getFavorites();
	const existingIndex = favorites.findIndex((f) => f.id === id);
	if (existingIndex >= 0) {
		favorites.splice(existingIndex, 1);
		write(FAVORITES_KEY, favorites);
		return false;
	}
	favorites.unshift({ id, name: meta.name, url: meta.url });
	write(FAVORITES_KEY, favorites);
	return true;
}

function getRecent(): RecentRecord[] {
	return read<RecentRecord>(RECENT_KEY);
}

function recordView(meta: { url: string; name: string }) {
	const recent = getRecent().filter((r) => r.url !== meta.url);
	recent.unshift({ url: meta.url, name: meta.name, viewedAt: Date.now() });
	write(RECENT_KEY, recent.slice(0, RECENT_LIMIT));
}

declare global {
	interface Window {
		cheatsheetFavorites?: {
			getFavorites: typeof getFavorites;
			isFavorite: typeof isFavorite;
			toggle: typeof toggle;
			getRecent: typeof getRecent;
			recordView: typeof recordView;
		};
	}
}

window.cheatsheetFavorites = { getFavorites, isFavorite, toggle, getRecent, recordView };
window.dispatchEvent(new CustomEvent('cheatsheet:favorites-ready'));
