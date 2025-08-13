import React, { useState } from 'react';
import type { User } from '../types';
import { ChevronDownIcon } from './Icons';

interface UserSelectorProps {
    users: User[];
    currentUser: User;
    onSelectUser: (user: User) => void;
}

const UserSelector: React.FC<UserSelectorProps> = ({ users, currentUser, onSelectUser }) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-3"
            >
                <span className="text-sm font-semibold text-brand-text">{currentUser.name}</span>
                <div className="w-9 h-9 rounded-full bg-brand-primary flex items-center justify-center text-white font-bold text-lg">
                    {currentUser.initials}
                </div>
                <ChevronDownIcon className={`w-4 h-4 text-brand-secondary transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div 
                    className="absolute z-20 right-0 mt-2 w-48 origin-top-right bg-brand-surface border border-brand-border rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none"
                    onMouseLeave={() => setIsOpen(false)}
                >
                    <div className="py-1">
                        {users.map((user) => (
                            <button
                                key={user.id}
                                onClick={() => {
                                    onSelectUser(user);
                                    setIsOpen(false);
                                }}
                                className="flex items-center w-full px-4 py-2 text-sm text-left text-brand-text hover:bg-brand-bg-alt gap-3"
                            >
                                <div className="w-8 h-8 rounded-full bg-brand-primary flex items-center justify-center text-white font-bold text-sm">
                                    {user.initials}
                                </div>
                                <span>{user.name}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserSelector;
