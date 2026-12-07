import { expertiseToTopic, postApi } from "../api/postApi";
import { useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth, useAuthReady } from "../api/api";
import { useInterviewCooldown } from "../hooks/useInterviewCooldown";
import CreatePostTopBar from "../components/post/PostTop";
import CreatePostAuthorStrip from "../components/post/CreatePostAuth";
import CreatePostToolbar from "../components/post/PostTool";
import CreatePostEditor, { type PostBlock } from "../components/post/PostEdit";
import { renderInlineMarkdown } from "../components/post/renderInlineMarkdown";

type BlockType = PostBlock["type"];

export default function CreatePostPage() {
    const navigate = useNavigate()
    const ready = useAuthReady()
    const user = useAuth()
    const { isFailed } = useInterviewCooldown()
    const [title, setTitle] = useState('')
    const topic = expertiseToTopic(user?.expertise)
    const [blocks, setBlocks] = useState<PostBlock[]>([
        { type: 'paragraph', text: ''}
    ])
    const [activeBlockIndex, setActiveBlockIndex] = useState(0)
    const blockRefs = useRef<(HTMLTextAreaElement | HTMLInputElement | null)[]>([])

    const [preview, setPreview] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    if (ready && isFailed) {
        return <Navigate to="/interview/failed" replace />
    }

    const addBlock = (type: BlockType, afterIndex: number) => {
        const newBlocks = [...blocks]
        const insertIndex = Math.min(Math.max(afterIndex + 1, 0), newBlocks.length)
        newBlocks.splice(insertIndex, 0, { type, text: ''})
        setBlocks(newBlocks)
        setActiveBlockIndex(insertIndex)
        requestAnimationFrame(() => {
            blockRefs.current[insertIndex]?.focus()
        })
    }

    const handleFormatInline = (syntax: "bold" | "italic" | "code" | "link") => {
        const idx = Math.min(Math.max(activeBlockIndex, 0), blocks.length - 1)
        const el = blockRefs.current[idx]
        const text = blocks[idx]?.text ?? ""
        const start = el?.selectionStart ?? text.length
        const end = el?.selectionEnd ?? text.length
        const selected = text.slice(start, end)

        let replacement = ""
        let selStart = start
        let selEnd = start
        if (syntax === "bold") {
            const inner = selected || "bold text"
            replacement = `**${inner}**`
            selStart = selected ? start + replacement.length : start + 2
            selEnd = selected ? start + replacement.length : start + 2 + inner.length
        } else if (syntax === "italic") {
            const inner = selected || "italic text"
            replacement = `*${inner}*`
            selStart = selected ? start + replacement.length : start + 1
            selEnd = selected ? start + replacement.length : start + 1 + inner.length
        } else if (syntax === "code") {
            const inner = selected || "code"
            replacement = `\`${inner}\``
            selStart = selected ? start + replacement.length : start + 1
            selEnd = selected ? start + replacement.length : start + 1 + inner.length
        } else {
            const inner = selected || "link text"
            const url = "https://example.com"
            replacement = `[${inner}](${url})`
            selStart = start + 2 + inner.length + 1
            selEnd = selStart + url.length
        }

        const nextText = text.slice(0, start) + replacement + text.slice(end)
        updateBlock(idx, nextText)
        requestAnimationFrame(() => {
            el?.focus()
            el?.setSelectionRange(selStart, selEnd)
        })
    }

    const removeBlock = (index: number) => {
        if (blocks.length <= 1) return
        const newBlocks = blocks.filter((_, i) => i !== index)
        setBlocks(newBlocks)
        setActiveBlockIndex((prev) => Math.min(prev, newBlocks.length - 1))
    }


    const updateBlock = (index: number, text: string) => {
        const newBlocks = [...blocks]
        newBlocks[index] = { ...newBlocks[index], text}
        setBlocks(newBlocks)
    }


    const buildContent = () => {
        const body = blocks.map((block) => {
            const text = block.text.trim()
            if (!text) return ""
            if (block.type === 'heading') return `## ${text}`
            if (block.type === 'quote') return `> ${text}`
            return text
        }).filter(Boolean).join("\n\n")

        return [title.trim(), body].filter(Boolean).join("\n\n")
    }


    const submitPost = async () => {
        if (!title.trim()) {
            setError("Title is required.")
            return
        }

        const content = buildContent()

        if (content.length < 10) {
            setError("Write at least 10 characters.")
            return
        }

        setSubmitting(true)
        setError(null)

        try {
            const created = await postApi.create(content)
            navigate(`/post/${created.id}`)
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to publish post")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <main className="flex-1 px-8 lg:px-12 py-8 max-w-6xl mx-auto">
            <div className="max-w-3xl mx-auto py-4 px-4">
                <CreatePostTopBar
                    topic={topic}
                    submitting={submitting}
                    preview={preview}
                    onTogglePreview={() => setPreview((prev) => !prev)}
                    onPublish={() => { void submitPost() }}
                />

                {error && (
                    <p className="mb-6 text-sm text-[#EF4444]">{error}</p>
                )}

                <CreatePostAuthorStrip user={user} topic={topic} />

                {!preview ? (
                    <CreatePostEditor
                        title={title}
                        onTitleChange={setTitle}
                        blocks={blocks}
                        onUpdateBlock={updateBlock}
                        onRemoveBlock={removeBlock}
                        onFocusBlock={setActiveBlockIndex}
                        blockRefs={blockRefs}
                        toolbar={
                            <CreatePostToolbar
                                onAddBlock={(type) => addBlock(type, activeBlockIndex)}
                                onFormatInline={handleFormatInline}
                            />
                        }
                    />
                ) : (
                    <div className="space-y-6">
                        <article className="prose prose-invert max-w-none">
                            <h1 className="font-[Newsreader,Georgia,serif] text-3xl font-normal tracking-tight text-[#F4F4F7] mb-4">
                                {title}
                            </h1>
                            <div className="text-sm text-[#9E9EA7] mb-6">
                                {topic} . 0 min read
                            </div>
                            <div className="space-y-6 text-[#C4C9D5] text-[17px] leading-[1.8] font-normal">
                                {blocks.map((block, index) => (
                                    <div key={index}>
                                        {block.type === 'paragraph' && (
                                            <p className="whitespace-pre-line text-[18px] text-[#E2E5EA] leading-relaxed font-normal">
                                                {renderInlineMarkdown(block.text)}
                                            </p>
                                        )}
                                        {block.type === 'heading' && (
                                            <h2 className="font-[Newsreader,Georgia,serif] pt-4 text-[26px] font-normal tracking-tight text-white">
                                                {renderInlineMarkdown(block.text)}
                                            </h2>
                                        )}
                                        {block.type === 'quote' && (
                                            <blockquote className="mt-4 border-l-2 border-[#2A2B35] pl-6 italic font-normal text-[#9E9EA7] leading-relaxed whitespace-pre-line">
                                                {renderInlineMarkdown(block.text)}
                                            </blockquote>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </article>
                    </div>
                )}
            </div>
        </main>
    )

}