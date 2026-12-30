<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import CopyButton from '#lib/CopyButton.svelte';
	import Icon from '#lib/Icon.svelte';
	import Player from '#lib/Player.svelte';
	import { categoryCounts, filterSounds, sounds, type Sound } from '#lib/sounds.ts';

	const ROW = 56;
	const OVERSCAN = 10;

	let query = $state('');
	let selected = $state<string[]>([]);
	let current = $state.raw<Sound>();
	let paused = $state(true);

	let scrollY = $state(0);
	let innerHeight = $state(900);
	let toolbarHeight = $state(0);
	let list: HTMLElement;
	let search: HTMLInputElement;
	let listTop = $state(0);

	const results = $derived(filterSounds(query, selected));

	// Only the rows near the viewport exist in the DOM; the list keeps its full height.
	const first = $derived(
		Math.max(
			0,
			Math.min(Math.floor((scrollY - listTop) / ROW) - OVERSCAN, results.length - OVERSCAN)
		)
	);
	const visible = $derived(
		results.slice(first, first + Math.ceil(innerHeight / ROW) + OVERSCAN * 2)
	);

	const measure = () => (listTop = list.getBoundingClientRect().top + window.scrollY);

	onMount(() => {
		const params = new URLSearchParams(location.search);
		query = params.get('q') ?? '';
		selected = categoryCounts
			.map(({ name }) => name)
			.filter((name) => params.getAll('in').includes(name));
		measure();
	});

	const filtersChanged = () => {
		const params = new URLSearchParams([
			...(query ? [['q', query]] : []),
			...selected.map((name) => ['in', name])
		]);
		goto(params.size ? `?${params}` : location.pathname, { shallow: true, replace: true });
		const top = listTop - toolbarHeight;
		if (window.scrollY > top) window.scrollTo(0, top);
	};

	const toggleCategory = (name: string) => {
		selected = selected.includes(name) ? selected.filter((s) => s !== name) : [...selected, name];
		filtersChanged();
	};

	const clear = () => {
		query = '';
		selected = [];
		filtersChanged();
	};

	const toggle = (sound: Sound) => {
		if (current === sound) {
			paused = !paused;
		} else {
			current = sound;
			paused = false;
		}
	};

	const step = (by: 1 | -1) => {
		const index = current ? results.indexOf(current) : -1;
		const next = index === -1 ? 0 : index + by;
		if (!results[next]) return;
		current = results[next];
		paused = false;

		const top = listTop + next * ROW;
		const above = top - toolbarHeight;
		const below = top + ROW * 3 - innerHeight;
		if (window.scrollY > above) window.scrollTo(0, above);
		else if (window.scrollY < below) window.scrollTo(0, below);
	};

	const onkeydown = (event: KeyboardEvent) => {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const target = event.target as HTMLElement;
		if (target.matches('input[type=range]')) return;

		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			step(event.key === 'ArrowDown' ? 1 : -1);
		} else if (event.key === '/' && target !== search) {
			event.preventDefault();
			search.focus();
		} else if (event.key === ' ' && current && !target.closest('input, button, a')) {
			event.preventDefault();
			paused = !paused;
		}
	};
</script>

<svelte:head>
	<title>Half-Life 2 sounds</title>
	<meta
		name="description"
		content="Search, play and download all {sounds.length.toLocaleString('en')} Half-Life 2 sounds."
	/>
</svelte:head>

<svelte:window bind:scrollY bind:innerHeight onresize={measure} {onkeydown} />

<main class={{ playing: current }}>
	<header>
		<h1><img src="/favicon.png" alt="" width="32" height="32" /> Half-Life 2 sounds</h1>
		<a href="https://github.com/ceifa/hl2-soundlist" target="_blank" rel="noreferrer">GitHub</a>
	</header>

	<div class="toolbar" bind:clientHeight={toolbarHeight}>
		<input
			class="search"
			type="search"
			placeholder="Search {sounds.length.toLocaleString('en')} sounds"
			aria-label="Search sounds"
			autocomplete="off"
			spellcheck="false"
			bind:this={search}
			bind:value={query}
			oninput={filtersChanged}
		/>
		<div class="categories" role="group" aria-label="Categories">
			{#each categoryCounts as { name, count } (name)}
				<button
					class={{ active: selected.includes(name) }}
					aria-pressed={selected.includes(name)}
					onclick={() => toggleCategory(name)}
				>
					{name} <span>{count}</span>
				</button>
			{/each}
		</div>
	</div>

	<p class="count" role="status">
		{results.length.toLocaleString('en')}
		{results.length === 1 ? 'sound' : 'sounds'}
		{#if query || selected.length}
			<button onclick={clear}>Clear filters</button>
		{/if}
	</p>

	<ul bind:this={list} style:height="{results.length * ROW}px">
		{#each visible as sound, i (sound.path)}
			{const active = $derived(sound === current)}
			<li
				class={{ active }}
				style:transform="translateY({(first + i) * ROW}px)"
				aria-setsize={results.length}
				aria-posinset={first + i + 1}
			>
				<button
					class="play"
					onclick={() => toggle(sound)}
					aria-label="{active && !paused ? 'Pause' : 'Play'} {sound.path}"
				>
					<Icon name={active && !paused ? 'pause' : 'play'} />
					<span class="path">
						<span class="folder">{sound.folder}</span><span class="name">{sound.name}</span>
					</span>
				</button>
				<CopyButton text={sound.path} />
				<a
					class="icon"
					href={sound.url}
					download={sound.name}
					aria-label="Download"
					title="Download"
				>
					<Icon name="download" />
				</a>
			</li>
		{/each}
	</ul>
</main>

{#if current}
	<Player sound={current} bind:paused onstep={step} />
{/if}

<style>
	:global {
		:root {
			color-scheme: dark;
			--width: 1040px;
			--bg: #101113;
			--raised: #1a1c1f;
			--hover: #212327;
			--line: #2c2f34;
			--text: #eceae6;
			--muted: #a09d97;
			--accent: #ff7a1a;
			--accent-strong: #ff9440;
		}

		body {
			margin: 0;
			overflow-y: scroll;
			background: var(--bg);
			color: var(--text);
			font:
				16px/1.4 system-ui,
				sans-serif;
		}

		button {
			font: inherit;
			color: inherit;
			background: none;
			border: 0;
			cursor: pointer;
		}

		input[type='range'] {
			accent-color: var(--accent);
			cursor: pointer;
		}

		:focus-visible {
			outline: 2px solid var(--accent);
			outline-offset: 2px;
		}

		.icon {
			flex: none;
			display: grid;
			place-items: center;
			width: 44px;
			height: 44px;
			padding: 0;
			border-radius: 50%;
			color: var(--muted);
		}

		.icon:hover:not(:disabled) {
			background: var(--hover);
			color: var(--text);
		}

		.icon.on {
			color: var(--accent);
		}

		.icon:disabled {
			opacity: 0.4;
			cursor: default;
		}
	}

	main {
		max-width: var(--width);
		margin: 0 auto;
		padding: 0 24px 48px;
	}

	main.playing {
		padding-bottom: 140px;
	}

	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 28px 0 12px;
	}

	h1 {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 0;
		font-size: 22px;
		font-weight: 650;
	}

	header a {
		color: var(--muted);
		text-underline-offset: 3px;
	}

	.toolbar {
		position: sticky;
		top: 0;
		z-index: 1;
		padding: 12px 0;
		background: var(--bg);
		border-bottom: 1px solid var(--line);
	}

	.search {
		box-sizing: border-box;
		width: 100%;
		height: 52px;
		padding: 0 18px;
		border: 1px solid var(--line);
		border-radius: 10px;
		background: var(--raised);
		color: var(--text);
		font: inherit;
		font-size: 17px;
	}

	.search::placeholder {
		color: var(--muted);
		opacity: 1;
	}

	.categories {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-top: 12px;
	}

	.categories button {
		flex: none;
		height: 34px;
		padding: 0 12px;
		border-radius: 8px;
		background: var(--raised);
		font-size: 14px;
	}

	.categories button:hover {
		background: var(--hover);
	}

	.categories span {
		color: var(--muted);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
	}

	.categories .active,
	.categories .active:hover {
		background: var(--accent);
		color: #1a0d00;
	}

	.categories .active span {
		color: inherit;
	}

	.count {
		display: flex;
		align-items: center;
		gap: 12px;
		height: 24px;
		margin: 14px 0 10px;
		color: var(--muted);
		font-size: 14px;
	}

	.count button {
		padding: 0;
		color: var(--accent);
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	ul {
		position: relative;
		margin: 0 -12px;
		padding: 0;
		list-style: none;
	}

	li {
		position: absolute;
		inset: 0 0 auto;
		display: flex;
		align-items: center;
		box-sizing: border-box;
		height: 56px;
		padding-right: 4px;
		border-radius: 10px;
	}

	li:hover {
		background: var(--raised);
	}

	li.active {
		background: var(--hover);
	}

	.play {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 14px;
		min-width: 0;
		height: 100%;
		padding: 0 12px;
		border-radius: 10px;
		text-align: left;
	}

	.play:focus-visible {
		outline-offset: -2px;
	}

	.play > :global(svg) {
		flex: none;
		color: var(--muted);
	}

	li:hover .play > :global(svg),
	li.active .play > :global(svg),
	li.active .name {
		color: var(--accent);
	}

	.path {
		display: flex;
		min-width: 0;
		white-space: nowrap;
	}

	.folder {
		flex: 0 1 auto;
		overflow: hidden;
		text-overflow: ellipsis;
		color: var(--muted);
	}

	.name {
		flex: 0 0 auto;
		max-width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	@media (max-width: 720px) {
		main {
			padding-inline: 16px;
		}

		header {
			padding-top: 16px;
		}

		.categories {
			flex-wrap: nowrap;
			margin-inline: -16px;
			padding-inline: 16px;
			overflow-x: auto;
			scrollbar-width: none;
		}

		.categories button {
			height: 40px;
		}

		.play {
			gap: 10px;
		}

		.path {
			flex-direction: column-reverse;
		}

		.folder {
			font-size: 13px;
		}
	}
</style>
