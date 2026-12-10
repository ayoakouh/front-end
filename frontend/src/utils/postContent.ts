import type { PostBlock } from "../types/posts";

export const POST_CONTENT_MIN_LENGTH = 10;
export const POST_CONTENT_MAX_LENGTH = 5000;

export interface ParsedPostForEdit {
    title: string;
    blocks: PostBlock[];
}

/**
 * Serializes a post title and structured blocks into the stored markdown-like
 * content string. Multiline quotes prefix every line with `> ` so they
 * round-trip cleanly.
 */
export function serializePostContent(title: string, blocks: PostBlock[]): string {
    const cleanTitle = title.replace(/\r\n/g, "\n").trim();

    const body = blocks
        .map((block) => {
            const raw = block.text.replace(/\r\n/g, "\n").trim();
            if (!raw) return "";
            if (block.type === "heading") {
                return `## ${raw.replace(/\s*\n+\s*/g, " ")}`;
            }
            if (block.type === "quote") {
                return raw
                    .split("\n")
                    .map((line) => (line.trim() ? `> ${line}` : ">"))
                    .join("\n");
            }
            return raw;
        })
        .filter(Boolean)
        .join("\n\n");

    return [cleanTitle, body].filter(Boolean).join("\n\n");
}

/**
 * Parses a post body (without the title line) into structured blocks.
 * Preserves intentional single line breaks inside paragraphs and multiline quotes.
 */
export function parseBlocksFromBody(bodyContent: string): PostBlock[] {
    const normalized = bodyContent.replace(/\r\n/g, "\n");
    const blocks: PostBlock[] = [];
    let paragraphLines: string[] = [];
    let quoteLines: string[] = [];

    const flushParagraph = () => {
        const text = paragraphLines.join("\n").trim();
        if (text) blocks.push({ type: "paragraph", text });
        paragraphLines = [];
    };

    const flushQuote = () => {
        const text = quoteLines.join("\n").trim();
        if (text) blocks.push({ type: "quote", text });
        quoteLines = [];
    };

    for (const rawLine of normalized.split("\n")) {
        const trimmedStart = rawLine.trimStart();

        if (!trimmedStart.trim()) {
            flushParagraph();
            flushQuote();
        } else if (trimmedStart.startsWith("## ")) {
            flushParagraph();
            flushQuote();
            const headingText = trimmedStart.slice(3).trim();
            if (headingText) {
                blocks.push({ type: "heading", text: headingText });
            }
        } else if (trimmedStart.startsWith("> ") || trimmedStart === ">") {
            flushParagraph();
            const quoteLine = trimmedStart.startsWith("> ") ? trimmedStart.slice(2) : "";
            quoteLines.push(quoteLine);
        } else {
            flushQuote();
            paragraphLines.push(rawLine.trimEnd());
        }
    }

    flushParagraph();
    flushQuote();

    return blocks;
}

/**
 * Parses a raw stored post content string into editable title + blocks.
 * - Does not truncate the title.
 * - Does not duplicate single-line legacy posts into the body.
 */
export function parsePostContentForEdit(rawContent: string): ParsedPostForEdit {
    const normalized = rawContent.replace(/\r\n/g, "\n").trim();
    if (!normalized) {
        return { title: "", blocks: [{ type: "paragraph", text: "" }] };
    }

    const newlineIdx = normalized.indexOf("\n");
    if (newlineIdx === -1) {
        return {
            title: normalized,
            blocks: [{ type: "paragraph", text: "" }],
        };
    }

    const title = normalized.slice(0, newlineIdx).trim();
    const bodyRaw = normalized.slice(newlineIdx + 1).trim();
    const blocks = bodyRaw ? parseBlocksFromBody(bodyRaw) : [];

    return {
        title,
        blocks: blocks.length > 0 ? blocks : [{ type: "paragraph", text: "" }],
    };
}
