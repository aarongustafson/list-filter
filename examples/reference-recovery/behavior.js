export function mount(root) {
	const recovery = root.querySelector('#recovery');
	const repair = root.querySelector('#repair');
	const handleRepair = () => {
		recovery.htmlFor = 'recovery-list';
	};
	repair?.addEventListener('click', handleRepair);
	return () => repair?.removeEventListener('click', handleRepair);
}
