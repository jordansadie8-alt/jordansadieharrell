export declare global {
  interface ReaderOptions {
    src?: string
    images?: string[]
    start?: number
    title?: string
    mode?: "single" | "spread"
    download?: boolean
  }
  interface Document {
    addEventListener<K extends keyof CustomEventMap>(
      type: K,
      listener: (this: Document, ev: CustomEventMap[K]) => void,
    ): void
    removeEventListener<K extends keyof CustomEventMap>(
      type: K,
      listener: (this: Document, ev: CustomEventMap[K]) => void,
    ): void
    dispatchEvent<K extends keyof CustomEventMap>(ev: CustomEventMap[K] | UIEvent): void
  }
  interface Window {
    spaNavigate(url: URL, isBack: boolean = false)
    addCleanup(fn: (...args: any[]) => void)
    openReader(opts: ReaderOptions): void
    showHint(text: string, x: number, y: number): void
  }
}
