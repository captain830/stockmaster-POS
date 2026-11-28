import { cn } from '../../utils/cn.js';

export function Card({ className, children }) {
  return <div className={cn('rounded-lg border bg-card', className)}>{children}</div>;
}

export function CardHeader({ className, children }) {
  return <div className={cn('p-5 border-b', className)}>{children}</div>;
}

export function CardTitle({ className, children }) {
  return <h2 className={cn('text-lg font-semibold', className)}>{children}</h2>;
}

export function CardBody({ className, children }) {
  return <div className={cn('p-5', className)}>{children}</div>;
}

// Default export so `import Card from '.../Card.jsx'` works
export default Card;