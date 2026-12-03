import { forwardRef } from 'react';
import { Link, type LinkProps } from 'react-router';

type LinkBehaviorProps = Omit<LinkProps, 'to'> & { href: LinkProps['to'] };

export const LinkBehavior = forwardRef<HTMLAnchorElement, LinkBehaviorProps>(
  function LinkBehavior({ href, ...props }, ref) {
    if (typeof href === 'string' && /^(https?:|mailto:|tel:)/.test(href)) {
      return <a ref={ref} href={href} {...props} />;
    }
    return <Link ref={ref} to={href} {...props} />;
  },
);
