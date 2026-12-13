/** Mounts the live machine on a figure built by build.mjs; returns a function that stops it. */
export declare function mount(figure: Element, data: Record<string, unknown>, options?: { startAt?: number }): () => void;
