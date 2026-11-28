import { cn } from '../../utils/cn.js';

export default function Select({ className, children, ...props }) {
  return (
    <select
      className={cn(
        'w-full h-10 px-3 border rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}