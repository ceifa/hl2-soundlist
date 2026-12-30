<script lang="ts">
	import Icon from './Icon.svelte';

	let { text }: { text: string } = $props();

	let copied = $state('');

	const copy = async () => {
		await navigator.clipboard.writeText(text);
		copied = text;
		setTimeout(() => (copied = ''), 1200);
	};
</script>

<button class="icon" onclick={copy} aria-label="Copy path" title="Copy path">
	<Icon name={copied === text ? 'check' : 'copy'} />
</button>
