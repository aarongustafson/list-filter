import {
	ListFilterElement,
	type ListFilterChangeDetail,
	type ListFilterErrorDetail,
} from '@aarongustafson/list-filter';
import { defineListFilter } from '@aarongustafson/list-filter/define.js';

const filter: ListFilterElement = document.createElement('list-filter');
filter.htmlFor = 'items';
filter.htmlFor = null;
filter.htmlFor = undefined;
filter.search = true;
filter.categories = false;
for (const property of [
	'searchLabel',
	'searchPlaceholder',
	'categoriesLabel',
	'categoriesPlaceholder',
	'resetLabel',
	'outputLabel',
	'outputLabelZero',
	'outputLabelOne',
	'outputLabelTwo',
	'outputLabelFew',
	'outputLabelMany',
	'outputLabelOther',
	'announce',
] as const) {
	const override: string | null = filter[property];
	filter[property] = 'Texto';
	filter[property] = null;
	filter[property] = undefined;
	void override;
}
// @ts-expect-error Localized strings do not accept numeric values.
filter.searchLabel = 42;
const refreshed: boolean = filter.refresh();
const reset: boolean = filter.reset();
const registered: boolean = defineListFilter();

filter.addEventListener('list-filter:change', (event) => {
	const detail: ListFilterChangeDetail = event.detail;
	const count: number = detail.shown;
	const reason: 'init' | 'refresh' | 'search' | 'category' | 'reset' =
		detail.reason;
	void [count, reason];
});
filter.addEventListener('list-filter:error', (event) => {
	const detail: ListFilterErrorDetail = event.detail;
	const message: string = detail.message;
	void message;
});

// @ts-expect-error Boolean presence properties do not accept search modes.
filter.search = 'fuzzy';
// @ts-expect-error The component emits structured count details, not strings.
const invalid: ListFilterChangeDetail = { shown: '3' };
void [refreshed, reset, registered, invalid];
