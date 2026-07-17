import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export default forwardRef(function TextInput({ type = 'text', className = '', isFocused = false, ...props }, ref) {
    const localRef = useRef(null);
    useImperativeHandle(ref, () => ({ focus: () => localRef.current?.focus() }));
    useEffect(() => { if (isFocused) localRef.current?.focus(); }, [isFocused]);

    return (
        <input
            {...props}
            type={type}
            className={`min-h-11 w-full border-2 border-black bg-white px-3 py-2 text-base text-black placeholder:text-gray-500 transition-colors duration-150 focus:border-signal focus:outline-none focus:ring-0 disabled:bg-muted disabled:text-gray-600 ${className}`}
            ref={localRef}
        />
    );
});
