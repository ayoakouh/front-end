import type { ReactNode } from 'react'
import NexusHeader from './NexusHeader'
import NexusFooter from './NexusFooter'


type NexusShellProps = {
    children: ReactNode
}

export default function NexusShell({ children }: NexusShellProps) {
    return (
        <div className="min-h-screen flex flex-col bg-[#0E0F13] text-[#F4F4F7]">
        <NexusHeader />
        <main className="flex-1 w-full flex flex-col">{children}</main>
        <NexusFooter/>
        </div>
    )
}