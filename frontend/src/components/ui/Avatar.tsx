// import type React from "react";



// interface AvatarProps {
//     name: string;
//     size?: 'sm' | 'md' | 'lg';
//     shape?: 'circle' | 'rounded';
// }


// function getInitials(name: string): string {
//     if (!name) return '?';
//     return name[0].toUpperCase();
// }



// const Avatar: React.FC<AvatarProps> = ({
//     name = 'User',
//     size = 'md',
//     shape = 'circle'
// }) => {
//     const sizeClasses = {
//         'sm' : 'h-8 w-8',
//         'md' : 'h-10 w-10',
//         'lg' : 'h-12 w-12'
//     };
//     const shapeClasses = shape === 'circle' ? 'rounded-full' : 'rounded-lg';

//     const textColor = 'text-on-primary';
//     const bgColor  = 'bg-surface-tint';


//     return (
//         <div className={`
//             ${sizeClasses[size]}
//             ${shapeClasses}
//             ${textColor}
//             ${bgColor}
//             flex items-center justify-center font-sans font-medium text-sm
//            `}
//            aria-label={`Avatar for ${name}`}
//         >
//             {getInitials(name)}
//         </div>
//     );
// };


// export default Avatar;




type AvatarProps = {
    name: string
    size?: string
}

//  []=> type AvatarProps = {name: string; size?: string}
// [WHAT IT DOES]   : Defines a Blueprint (type) for the props (input) out Avatar component will accept. name must be a text string, and size is an optional (?) text string.
// [WHY WE NEED IT] : TypeScript uses this to catch bugs. If someone tries to pass a number instead of a text string for name, TypeScript will warn you immediately in your editor.


export function getInitials(name: string): string {
    const parts = name.trim().split(' ')
    if (parts.length >= 2)
        return (parts[0][0] + parts[1][0]).toUpperCase()
    return name.substring(0, 2).toUpperCase()
}


//  []=>  function getInitials(name: string): string {
//  [WHAT IT DOES]   : Declares a standard helper function names getInitials. It takes one parameter named name which must be a string (text), and the : string at the end promises that this function will return a string
//  [WHY WE NEED IT] : WE want to turn  full names into clean 2-letter initials (like "Anas k." => "AK") for our avatars.

//  []=>  const parts = name.trim().split(' ')
//  [WHAT IT DOES] : 
//     [a .trim()] : remove any accidental whitespace at the beginning or end the name (e.g, "  John Doe    " becomes "John Doe").
// [b .split(" ")] : Splits the string into an array of smaller strings whereever there is a space character.
// [WHY WE NEED IT]: To separate a full name into individual words (first name, last name, etc).


//  []=>  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
//  [WHAT IT DOES]          :
//      [parts.length >= 2] : Checks if there are at least two words (e.g first and last name).
//      [parts[0][0]]       : Takes the first word (parts[0]) and grabs its first letter ([0]).
//      [parts[1][0]]       : Takes the second word (parts[1]) and grabs its first letter ([0]).
//                [+]       : Joins the Two letters together.
//   [.toUpperCase()]       : Ensures the resulting initials are capitalized (e.g, "ak" becomes "AK").
//   [WHY WE NEED IT]       :  Handle standard first + last name formatting.
 


// []=> return name.substring(0, 2).toUpperCase()
// [WHAT IT DOES]   : if the person only has a single name (e.g, "Anas"), parts.length is less then 2, so it skips the if block and runs this fallback. .substring(0, 2) grabs the first 2 characters of the name. and .toUpperCase() capitalize them.
// [WHY WE NEED IT] : Prevents Crashes if someone has a single-word username or display name



export default function Avatar({name, size = "w-10 h-10"}: AvatarProps) {
    const initials = getInitials(name)

    return (
        <div className={`${size} rounded-full bg-bg-elevated border border-border-subtle flex items-center justify-center font-medium text-xs shrink-0`}>
            {initials}
        </div>
    )
}

// []=> export default function Avatar({name, size="w-10 h-10"}: AvatarProps) {
// [WHAT IT DOES]        : Declares our React component function and exports it
// [Props Destructuring] : Inside the curly braces { name, size = "w-10 h-10" }, we are unpacking the object passed by the parent componet. if the parent doesn't provide a size, it automatically falls back to "w-10 h-10".



// []=> const initials = getInitials(name)
// [WHAT IS DOES]   : Calles our helper function getInitials(name) and stores the resulting string (e.g, "AK") in constant variable name initials.
// [WHY WE NEED IT] : keeps our JSX clean bt computing before returning the HTML structure.



// [] => return (
// [] =>  <div className={`${size} rounded-full bg-bg-elevated border border-border-subtle text-text-primary flex items-center justify-center font-medium text-xs shrink-0`}>
// [] =>        {initials}
// [] =>   </div>
// [] => )


// [WHAT IT DOES] : Returns the HTML structure (div) that renders the avatar circle, injecting our computed {initials} text right in the middle.

// [DETAILED TAILWIND & CSS BREAKDOWN FOR THE DIV CLASSES] : 
//         [1. ${size}] : 
//                 - Uses JavaScript template literal (f-string) interpolation to inject the width and height classes. If size="w-8 h-8", it evaluates to w-8 h-8.
//                 - w-10 h-10 : sets width and height to 2.5rem (40px).
//         [2. rounded-full] : 
//                  - CSS Equivalent: border-radius: 9999px;
//                  - What it does: Forces the corners to be full rounded, turing any square box into a perfect circle or a pill shape.
//         [3. bg-bg-elevated] : 
//                  - CSS Equivalent : background-color: #1A1B22;
//                  - What it does   : Sets the background color of the avata to our dark surface token (surface-high from DESIGN.md). Using bracket notation [#...] allows use to pass custom hex colors directly without touching a CSS file.
//         [4. border border-border-subtle] :
//                  -  border : Applies a default 1-pixel border width (border-width: 1px).
//                  -  border-border-subtle : Sets the border color to our subtle dark border token from DESIGN.md. this gives the avatar a clean, crisp edge against the dark canvas background.
//         [5. text-text-primary] : 
//                  -  CSS Equivalent : color: #F4F4F7;
//                  -  What it does : Sets the text color of the initials to our primary text token (off-white) so it's easily readable.
//         [6. flex items-center justify-center] :
//                  - CSS Equivalent : display: flex; align-items: center; justify-content: center;
//                  - What it does   : Turns the div into a Flexbox container and centers its chile ({initials}) perfectly in the exact center , both vertically (items-center) and horizontally (justfy-center).
//         [7. font-medium] : 
//                  - CSS Equivalent: font-weight: 500;
//                  - What it does: Makes the initials text slightly bolder then normal text (medium weight), giving it a polished UI look.
//         [8. text-xs] :
//                  -  CSS Equivalent: font-size: 0.75rem; (12px) line-height: 1re; (16px).
//                  -  What it does :   Sets a small font size appropriate for compact avatar badges
//         [9. shrink-0] :
//                  - CSS Equivalent : flex-shrink: 0;
//                  - What it does : Prevents flexbox from squishing or shrinking the avatar if the parent container runs out of space. It guarantees the avatar stays a fixed, perfect circle

