import { Link, NavLink, useNavigate } from "react-router-dom";
import { Flame } from "lucide-react";
import { useAuth } from "../context/auth";
import { UserSearchInput } from "./UserSearchInput";

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="navbar">
      <div className="flex items-center gap-4">
        <Link to="/" className="brand">
          <span className="brand-flame-badge" aria-hidden="true">
            <Flame className="w-4 h-4" />
          </span>
          <span>Simmer</span>
        </Link>
        <UserSearchInput currentUserId={user?.id} className="w-48 sm:w-64" />
      </div>
      <nav>
        {/* US2.2: Recipe Search & Discovery Navigation */}
        <NavLink to="/recipes">Explore</NavLink>
        {/* US4.1: Friend Search & Network Navigation */}
        <NavLink to="/friends">Find Friends</NavLink>

        {user ? (
          <>
            {/* US1.5: Personal Recipe Tab Navigation */}
            <NavLink to="/recipes/my-recipes">My Recipes</NavLink>
            {/* US4.2: Grocery Checklist Navigation */}
            <NavLink to="/grocery">Grocery</NavLink>
            {/* US1.4: Recipe Creation Navigation */}
            <NavLink to="/recipes/new">New Recipe</NavLink>
            {/* US3.1: Community Dish Post Creation Navigation */}
            <NavLink to="/posts/new">New Post</NavLink>
            {/* US1.3: User Profile Navigation */}
            <NavLink to="/profile">Profile</NavLink>
            {/* US1.2: Admin Console Navigation */}
            {user.role === "admin" && <NavLink to="/admin">Admin</NavLink>}
            {/* US1.1: User Logout */}
            <button className="link-button" onClick={() => { logout(); navigate("/"); }}>
              Log out
            </button>
          </>
        ) : (
          <>
            {/* US1.1: User Login & Registration Navigation */}
            <NavLink to="/login">Log in</NavLink>
            <NavLink to="/register" className="button">Sign up</NavLink>
          </>
        )}
      </nav>
    </header>
  );
}