import { cn } from '../../utils/cn.js';

export default function Input({ className, ...props }) {
  return (
    <input
      className={cn(
        'w-full h-10 px-3 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring',
        className
      )}
      {...props}
    />
  );
}