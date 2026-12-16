import type { ReactNode } from "react";
import { useContext } from "react";
import { AuthContext } from "../../Context/AuthContext";
import type { Role } from "../../Context/AuthContext";

interface CanProps {
  roles?: Role[];
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * In-page role/permission guard.
 * Conditionally renders children if the current user has any of the allowed roles.
 */
export const Can = ({ roles, children, fallback = null }: CanProps) => {
  const auth = useContext(AuthContext);
  const userRole = auth?.user?.role;

  if (!roles || roles.length === 0) {
    return <>{children}</>;
  }

  if (userRole && roles.includes(userRole)) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
};

export default Can;
