import paths from '../../static/hl2/path.txt?raw';

export type Sound = { path: string; folder: string; name: string; url: string; category: string };

const categories: Record<string, string> = {
	ambience: 'Ambient',
	ambient: 'Ambient',
	buttons: 'Buttons',
	combined: 'Combined',
	common: 'Common',
	doors: 'Doors',
	friends: 'Friends',
	hl1: 'HL1',
	items: 'Items',
	music: 'Music',
	npc: 'NPC',
	physics: 'Physics',
	plats: 'Plats',
	player: 'Player',
	test: 'Test',
	ui: 'UI',
	vehicles: 'Vehicles',
	vo: 'Voice overs',
	weapons: 'Weapons'
};

export const sounds: Sound[] = paths
	.split('\n')
	.map((line) => line.trim().replaceAll('\\', '/').replace('sound/', ''))
	// The list also carries batch-converter scripts (.bcs).
	.filter((path) => /\.(wav|mp3)$/.test(path))
	.map((path) => {
		const slash = path.lastIndexOf('/') + 1;
		return {
			path,
			folder: path.slice(0, slash),
			name: path.slice(slash),
			url: `/hl2/sound/${encodeURI(path)}`,
			category: categories[path.slice(0, path.indexOf('/'))] ?? 'Other'
		};
	});

export const categoryCounts = [...new Set([...Object.values(categories), 'Other'])].map((name) => ({
	name,
	count: sounds.filter((sound) => sound.category === name).length
}));

export function filterSounds(query: string, selected: string[]) {
	const words = query.toLowerCase().replaceAll('\\', '/').split(/\s+/).filter(Boolean);
	return sounds.filter(
		(sound) =>
			(selected.length === 0 || selected.includes(sound.category)) &&
			words.every((word) => sound.path.includes(word))
	);
}
