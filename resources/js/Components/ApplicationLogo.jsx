export default function ApplicationLogo({ className = '', ...props }) {
    return (
        <svg {...props} className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="MK Geo">
            <rect x="2" y="2" width="44" height="44" fill="#F2E6CC" stroke="currentColor" strokeWidth="3" />
            <path d="M12 35V13h5l7 10 7-10h5v22h-6V23l-6 8-6-8v12h-6Z" fill="currentColor" />
            <path d="M36 6v11H25" stroke="#22B8CB" strokeWidth="4" />
        </svg>
    );
}
