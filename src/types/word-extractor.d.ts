declare module 'word-extractor' {
  export default class WordExtractor {
    extract(
      source: string | Buffer,
    ): Promise<{
      getBody(): string;
      getEndnotes(): string;
      getFootnotes(): string;
      getHeaders(options?: { includeFooters?: boolean }): string;
      getFooters(): string;
    }>;
  }
}
