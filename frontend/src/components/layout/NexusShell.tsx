import type { ReactNode } from 'react'
import NexusHeader from './NexusHeader'
import NexusFooter from './NexusFooter'


type NexusShellProps = {
    children: ReactNode
}

export default function NexusShell({ children }: NexusShellProps) {
    return (
        <div className="min-h-screen flex flex-col bg-bg-base text-text-primary">
        <NexusHeader />
        <main className="flex-1 w-full flex flex-col">{children}</main>
        <NexusFooter/>
        </div>
    )
}