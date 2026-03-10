"use client";

import Image from "next/image";

export function ProfileButton() {
    return (
        <div className="absolute top-4 left-4 z-50">
            <a href="https://egekaya.net" target="_blank" rel="noopener noreferrer">
                <div className="ui-glass ui-glass-hover relative h-12 w-12 overflow-hidden rounded-full cursor-pointer transition-opacity hover:opacity-90">
                    <Image
                        src="/profile.jpg"
                        alt="Profile"
                        fill
                        className="object-cover"
                    />
                </div>
            </a>
        </div>
    );
}
