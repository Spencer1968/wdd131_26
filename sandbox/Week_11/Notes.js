// Local Storage
// localStorage.setItem(key, value);
// localStorage.getItem(key);
// localStorage.removeItem(key);
// localStorage.clear();

// localStorage.setItem('name', 'John Doe');
// const name = localStorage.getItem('name');
// console.log(name); // Output: John Doe

// localStorage.setItem('user', JSON.stringify(user))
// const getUser = JSON.parse(localStorage.getItem('user'));
// console.log(getUser); // Output: { name: 'John Doe', age: 30 }

let tasks = [];

function setLocalStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function getLocalStorage(key) {
    const storedValue = localStorage.getItem(key);
    if (storedValue) {
        return JSON.parse(storedValue);
    }
    return [];
}