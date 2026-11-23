type PageHeadingProps = {
    title: string;
    description: string;
};

export function PageHeading({title, description} : PageHeadingProps) {
    return (
        <header className="mb-6">
            <p className="text-xs font-semibold tracking-widest text-gray-400"> YOUR NETWORK</p>
            <h1 className="mt-2 text-3xl font-semibold text-white">{title}</h1>
            <p className="mt-2 text-sm text-gray-400">{description}</p>
        </header>
    );
}