<script lang="ts">
	import { onMount } from 'svelte';
	import CopyButton from './CopyButton.svelte';
	import Icon from './Icon.svelte';
	import type { Sound } from './sounds.ts';

	let {
		sound,
		paused = $bindable(),
		onstep
	}: { sound: Sound; paused: boolean; onstep: (step: 1 | -1) => void } = $props();

	let audio: HTMLAudioElement;
	let time = $state(0);
	let duration = $state(0);
	let volume = $state(0.75);
	let loop = $state(false);
	let failed = $state(false);

	onMount(() => {
		volume = Number(localStorage.getItem('volume') ?? 0.75);
	});

	$effect(() => {
		sound;
		if (paused) audio.pause();
		// Rejects when another sound is picked before this one loads; onerror covers real failures.
		else audio.play().catch(() => {});
	});

	// Most sounds last under a second or two, where m:ss would read 0:00.
	const format = (seconds: number) =>
		duration < 10
			? `${seconds.toFixed(1)}s`
			: `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
</script>

<section class="player" aria-label="Player">
	<audio
		bind:this={audio}
		src={sound.url}
		{loop}
		onplay={() => (paused = false)}
		onpause={() => (paused = true)}
		bind:currentTime={time}
		bind:duration
		bind:volume
		onloadstart={() => (failed = false)}
		onerror={() => {
			failed = true;
			paused = true;
		}}
	></audio>

	<div class="controls">
		<button class="icon" onclick={() => onstep(-1)} aria-label="Previous sound">
			<Icon name="previous" />
		</button>
		<button
			class="icon main"
			onclick={() => (paused = !paused)}
			disabled={failed}
			aria-label={paused ? 'Play' : 'Pause'}
		>
			<Icon name={paused ? 'play' : 'pause'} size={24} />
		</button>
		<button class="icon" onclick={() => onstep(1)} aria-label="Next sound">
			<Icon name="next" />
		</button>
	</div>

	<div class="now">
		<div class="title" title={sound.path}>{sound.name}</div>
		{#if failed}
			<div class="error" role="alert">This browser can't play this file. Download it instead.</div>
		{:else}
			<div class="progress">
				<input
					type="range"
					min="0"
					max={duration || 1}
					step="0.01"
					bind:value={time}
					aria-label="Position"
				/>
				<span class="time">{format(time)} / {format(duration || 0)}</span>
			</div>
		{/if}
	</div>

	<div class="extras">
		<button
			class={['icon', { on: loop }]}
			onclick={() => (loop = !loop)}
			aria-pressed={loop}
			aria-label="Loop"
			title="Loop"
		>
			<Icon name="loop" />
		</button>
		<CopyButton text={sound.path} />
		<a class="icon" href={sound.url} download={sound.name} aria-label="Download" title="Download">
			<Icon name="download" />
		</a>
		<label class="volume" title="Volume">
			<Icon name={volume === 0 ? 'muted' : 'volume'} />
			<input
				type="range"
				min="0"
				max="1"
				step="0.01"
				bind:value={volume}
				oninput={() => localStorage.setItem('volume', String(volume))}
				aria-label="Volume"
			/>
		</label>
	</div>
</section>

<style>
	.player {
		position: fixed;
		inset: auto 0 0;
		z-index: 2;
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: 24px;
		padding: 12px max(24px, calc((100vw - var(--width)) / 2 + 24px));
		padding-bottom: calc(12px + env(safe-area-inset-bottom));
		background: var(--raised);
		border-top: 1px solid var(--line);
	}

	.controls,
	.extras,
	.progress,
	.volume {
		display: flex;
		align-items: center;
	}

	.main {
		background: var(--accent);
		color: #1a0d00;
	}

	.main:hover:enabled {
		background: var(--accent-strong);
		color: #1a0d00;
	}

	.on {
		color: var(--accent);
	}

	.title {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-weight: 600;
	}

	.progress {
		gap: 12px;
	}

	.progress input {
		flex: 1;
		min-width: 0;
	}

	.time {
		color: var(--muted);
		font-size: 13px;
		font-variant-numeric: tabular-nums;
	}

	.error {
		color: var(--accent);
		font-size: 14px;
	}

	.volume {
		gap: 8px;
		margin-left: 8px;
		color: var(--muted);
	}

	.volume input {
		width: 96px;
	}

	@media (max-width: 720px) {
		.player {
			grid-template-columns: auto 1fr;
			gap: 4px 12px;
			padding-inline: 12px;
		}

		.now {
			grid-column: 1 / -1;
			grid-row: 1;
			padding-inline: 4px;
		}

		.extras {
			justify-content: flex-end;
		}

		/* Phones have hardware volume keys, and iOS ignores the volume a page sets. */
		.volume {
			display: none;
		}
	}
</style>
