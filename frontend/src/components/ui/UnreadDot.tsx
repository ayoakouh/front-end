
export default function UnreadDot()
{
    return <span className="w-2 h-2 rounded-full bg-[#38E8A0] inline-block"/>
}


// export default function UnreadDot() : 
// [WHAT IT DOES]   : Declares a standard Javascript function named UnreadDot and exports it as the default export of this file.
// [WHY WE NEED IT] : React views components as functions that return UI. export default allows other files to import this component simply by writing import UnreadDot from './UnreadDot'.



// return <span className="w-2 h-2 rounded-full bg-[#38E8A0] inline-block" />
// [WHAT IT DOES]       : Return a self-closing HTML <span> tag styled with Tailwind CSS utility classes.
// [WHY WE NEED IT]     : React components must return JSX (a syntax extension combining HTML structure with javascript logic). Without return, the function returns undefined, and React renders noting.
// [Tailwind Breakdown] : 
//      [w-2 h-2]       : Sets width and height to 0.5rem (8 pixels). (w = width, h = height, 2 = 8px in Tailwind's spacing scale).
//      [rounded-full]  : Applies a maximum border-radiud (9999px), turning a square span into perfect circle.
//      [bg-[#38E8A0]]  : Sets the background color to the emerald #38E8A0 (our online/unread indicator color token from DESIGN.md).
//      [inline-block]  : Makes the span flow inline with the text or flex iterms while respecting width and height.
