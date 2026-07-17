export default function InputLabel({ value, className = '', children, ...props }) {
    return <label {...props} className={`block text-[11px] font-bold uppercase tracking-[0.16em] text-black ${className}`}>{value || children}</label>;
}
