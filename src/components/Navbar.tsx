"use client";

import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LogOut, Plus, User, Menu, List } from "lucide-react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useState } from "react";

export default function Navbar({ username }: { username?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-14">
          <Link href="/dashboard" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
              <List className="w-4 h-4 text-white" />
            </div>
            <span className="text-base font-semibold text-gray-900">
              Wishlist Tracker
            </span>
          </Link>

          <div className="hidden md:flex items-center space-x-2">
            <Link
              href="/dashboard/wishlists/new"
              className="btn-primary px-3 py-1.5 text-sm rounded-lg flex items-center space-x-1.5"
            >
              <Plus size={16} />
              <span>New Wishlist</span>
            </Link>

            <DropdownMenu.Root open={open} onOpenChange={setOpen}>
              <DropdownMenu.Trigger asChild>
                <button className="btn-secondary px-3 py-1.5 text-sm rounded-lg flex items-center space-x-1.5">
                  <User size={16} />
                  <span>{username || "Account"}</span>
                </button>
              </DropdownMenu.Trigger>

              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className="min-w-[180px] bg-white rounded-lg border border-gray-200 shadow-lg p-1 z-50"
                  sideOffset={5}
                >
                  <DropdownMenu.Item asChild>
                    <Link
                      href="/profile"
                      className="flex items-center px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 rounded-md cursor-pointer outline-none"
                    >
                      <User size={14} className="mr-2" />
                      Profile Settings
                    </Link>
                  </DropdownMenu.Item>

                  <DropdownMenu.Separator className="h-px bg-gray-200 my-1" />

                  <DropdownMenu.Item asChild>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded-md cursor-pointer outline-none"
                    >
                      <LogOut size={14} className="mr-2" />
                      Sign Out
                    </button>
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>

          <div className="md:hidden">
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button
                  className="btn-secondary p-2 rounded-lg"
                  aria-label="Open menu"
                >
                  <Menu size={18} />
                </button>
              </DropdownMenu.Trigger>

              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className="min-w-[180px] bg-white rounded-lg border border-gray-200 shadow-lg p-1 z-50"
                  sideOffset={5}
                >
                  <DropdownMenu.Item asChild>
                    <Link
                      href="/dashboard/wishlists/new"
                      className="flex items-center px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 rounded-md cursor-pointer outline-none"
                    >
                      <Plus size={14} className="mr-2" />
                      New Wishlist
                    </Link>
                  </DropdownMenu.Item>

                  <DropdownMenu.Item asChild>
                    <Link
                      href="/profile"
                      className="flex items-center px-3 py-2 text-xs text-gray-700 hover:bg-gray-100 rounded-md cursor-pointer outline-none"
                    >
                      <User size={14} className="mr-2" />
                      Profile
                    </Link>
                  </DropdownMenu.Item>

                  <DropdownMenu.Separator className="h-px bg-gray-200 my-1" />

                  <DropdownMenu.Item asChild>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded-md cursor-pointer outline-none"
                    >
                      <LogOut size={14} className="mr-2" />
                      Sign Out
                    </button>
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </div>
      </div>
    </nav>
  );
}
