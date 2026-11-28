import { cn } from '../../utils/cn.js';

export default function Textarea({ className, ...props }) {
  return (
    <textarea
      className={cn(
        'w-full px-3 py-2 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring',
        className
      )}
      {...props}
    />
  );
}