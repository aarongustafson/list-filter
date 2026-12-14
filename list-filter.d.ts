export interface ListFilterChangeDetail {
	reason: 'init' | 'refresh' | 'search' | 'category' | 'reset';
	search: string;
	category: string;
	shown: number;
	total: number;
}

export interface ListFilterErrorDetail {
	code:
		| 'disconnected'
		| 'invalid-list'
		| 'list-owned'
		| 'invalid-search'
		| 'invalid-announce'
		| 'invalid-categories-map'
		| 'invalid-language'
		| 'invalid-template'
		| 'not-ready';
	message: string;
}

/** Light-DOM controls for filtering direct native list children. */
export class ListFilterElement extends HTMLElement {
	static readonly observedAttributes: string[];
	get htmlFor(): string;
	set htmlFor(value: string | null | undefined);
	search: boolean;
	categories: boolean;
	/** Authored overrides; null when absent. Null/undefined removes the attribute. */
	get searchLabel(): string | null;
	set searchLabel(value: string | null | undefined);
	get searchPlaceholder(): string | null;
	set searchPlaceholder(value: string | null | undefined);
	get categoriesLabel(): string | null;
	set categoriesLabel(value: string | null | undefined);
	get categoriesPlaceholder(): string | null;
	set categoriesPlaceholder(value: string | null | undefined);
	get resetLabel(): string | null;
	set resetLabel(value: string | null | undefined);
	get outputLabel(): string | null;
	set outputLabel(value: string | null | undefined);
	get outputLabelZero(): string | null;
	set outputLabelZero(value: string | null | undefined);
	get outputLabelOne(): string | null;
	set outputLabelOne(value: string | null | undefined);
	get outputLabelTwo(): string | null;
	set outputLabelTwo(value: string | null | undefined);
	get outputLabelFew(): string | null;
	set outputLabelFew(value: string | null | undefined);
	get outputLabelMany(): string | null;
	set outputLabelMany(value: string | null | undefined);
	get outputLabelOther(): string | null;
	set outputLabelOther(value: string | null | undefined);
	/** Authored setting; refresh validates polite/off and reports other strings. */
	get announce(): string | null;
	set announce(value: string | null | undefined);
	connectedCallback(): void;
	disconnectedCallback(): void;
	attributeChangedCallback(
		name: string,
		oldValue: string | null,
		newValue: string | null,
	): void;
	/** Refresh list content, configuration, and options; false on reported errors. */
	refresh(): boolean;
	/** Clear this component's filters without resetting an enclosing form. */
	reset(): boolean;
}

declare global {
	interface HTMLElementTagNameMap {
		'list-filter': ListFilterElement;
	}
	interface HTMLElementEventMap {
		'list-filter:change': CustomEvent<ListFilterChangeDetail>;
		'list-filter:error': CustomEvent<ListFilterErrorDetail>;
	}
}
