import Avatar from "./Avatar"
import UnreadDot from "./ui/UnreadDot"

type NotificationItemProps = {
    actorName:  string
    actionText: string
    context:    string
    time:       string
    unread:     boolean
    quote?:     string
    onClick?: () => void
}


export default function NotificationItem({actorName, actionText, context, time, unread, quote, onClick} : NotificationItemProps)
{
    return (
        <div
            onClick={onClick}
            role={onClick ? "button" : undefined}
            tabIndex={onClick ? 0 : undefined}
            onKeyDown={onClick ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onClick()
                }
            } : undefined}
            className={`flex items-start gap-3 sm:gap-4 px-4 sm:px-6 py-3.5 sm:py-4 border-s-2 transition-colors ${
                onClick ? 'cursor-pointer ' : ''
            }${
                unread
                    ? 'bg-bg-surface hover:bg-bg-elevated border-s-[#38E8A0]'
                    : 'bg-bg-surface hover:bg-bg-elevated border-s-transparent'
            }`}
        >
            <Avatar name={actorName} size="w-9 h-9 sm:w-10 sm:h-10 shrink-0" />

            <div className="flex-1 min-w-0">
                <p className={`text-sm leading-relaxed break-words ${unread ? 'text-text-primary' : 'text-text-secondary'}`}>
                    <strong className="font-semibold text-text-primary">{actorName}</strong>{' '}
                    {actionText}
                </p>

                {quote && (
                    <p className="mt-1.5 ps-3 border-s-2 border-border-subtle text-xs sm:text-sm italic text-text-secondary break-words">
                        "{quote}"
                    </p>
                )}

                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#6E7080]">
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-bg-elevated text-text-secondary text-[11px] font-medium">
                        {context}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{time}</span>
                </div>
            </div>

            {unread && (
                <div className="flex items-center pt-1.5 shrink-0">
                    <UnreadDot />
                </div>
            )}
        </div>
    )
}


// []=> import Avatar from "./Avatar"
// []=> import UnreadDot from "./ui/UnreadDot"
// [WHAT IT DOES] : Pulls two other components into this file so you can use them inside the JSX
// [WHY] : In React you never write HTML tags like <avatar> - you write the componet names you imported. Without these imports, <Avatar> would be unknown tag and React would error.

//  []=> type NotificationItemProps = {
//  []=> actorName: string
//  []=> actionText: string
//  []=> conText:    string
//  []=> time:   string
//  []=> unread: boolean
//  []=> quote?: string 
//  []=>  }

// [WHAT IT DOES] : Defines the contract - the exact shape of the object this component accepts.
// [WHY]          : It is a safety net. Later, in App.tsx, if you accidentally write <NotificationItem actorName={42} /> (a number where a string is expected) or forget context, TypeScript underlines it in red before you even run the app. This is the single biggest bug-killer in the project.

// []=> The ? on line 10 - optional props 'quote?: string'
// The ? means "this property is optional." The component must handle the case where it is missing - and it does. on line 26 with quote && (...) if you remove the ? but a caller forgets quote, TypeScript 
// yells. if you keep the ? and the caller forgets it, qoute is undefined and line 26 safely skips rendering. the mockup's second nofitication (Alex Rivera, "liked your recent post") has no qoute - that's
//  exactly why it's optional



// []=> export default function NotificationItem({actorName, actionText, context, time, unread, qoute,} : NotificationItemProps)
// [export default function] : declares a function and marks it as one export. export = this file's API. default = "the thing to import when someone writes import x from './NotificationIten'". only one default per file. (You can also do function X() {} then export default x on a separate line - same result, more verbose.)
// [NotificationItem] : the name, Capital letter is the convention: React only treats capitalized identifiers as components. <div> is a DOM element; <NotificationItem> is your component. Lowercase notificationitem would be treated as an unknown HTML tag and React would not find it.


// []=> ({...}: NotificationItemProps) - the parameter. this is destructuring. Instead of: 
//  function NotificationItem(props) {
//          const actorName = props.actorName
//      }
//  You pull each field out of the one object in one step. The : NotificationItemProps after the closing brace is the type annotation - it says "this object must match the blueprint."




// []=> <div className="flex iterms-start gap-4 p-4 rounded-[10px] bg-bg-elevated border border-border-subtle hover:border-border-strong transition-colors cursor-pointer">
// [WHAT IT DOES] : Renders the whole card - the row that holds avatar, text, and uread bot
// [WHY] : Every React componet return exactly one root element. this <div> is that single root. If you tried to return two sibling <div>s directly, React would error ("must return  a single JSX element").
// wrap them in one parent - that's what this is


// []=> The className attribute.
// In plain HTML you write class="...". In JSX you write className="..." because class is reserved word in JavaScript. Wherever you'd write class in HTML, write className in JSX. same for  for -> htmlfor, readonly -> readOnly

// []=> <Avatar name={actorName} size="w-10 h-10"/>
// [WHAT IT DOES] : Renders the actor's initials circle.
// [WHY] : Reuse. The same <Avatar> is used in the header (different size) and will be reused in the messages page. You write it once.
//  Props - the {} is Javascript. name={actorName} - the {} means "evaluate the JS expression inside and pass its value." Here actorName is variable holding the string, so you get name="Sofia Martinez".
//  size="w-10 h-10" - this one os a plain string literal (no braces needed), passed as the Tailwind classes for width/height.

// []=> <div className="flex-1 min-w-0">
// flex-1 = flex:1 1 0%