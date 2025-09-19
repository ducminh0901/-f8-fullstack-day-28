function sendRequest(method, url, callback) {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.onload = function () {
        if (this.status >= 200 && this.status < 400) {
            const data = JSON.parse(this.responseText);
            callback(null, data);
        } else {
            const error = new Error(`Mã lỗi: ${this.status}`);
            callback(error, null);
        }
    };
    xhr.send();
}

const userList = document.querySelector("#user-id-input");
const searchBtn = document.querySelector("#search-user-btn");

searchBtn.addEventListener("click", () => {
    const userId = userList.value.trim();

    if (userId <= 0 || userId > 10) {
        showError("Vui lòng nhập id từ 1 đến 10");
        return;
    }

    showLoading(true);

    sendRequest(
        "GET",
        `https://jsonplaceholder.typicode.com/users/${userId}`,
        (err, user) => {
            showLoading(false);
            if (err) {
                showError(err.message);
                return;
            }
            renderUser(user);
        }
    );
});

function renderUser(user) {
    document.querySelector("#user-name").textContent = user.name;
    document.querySelector("#user-email").textContent = user.email;
    document.querySelector("#user-phone").textContent = user.phone;
    document.querySelector("#user-website").textContent = user.website;
    document.querySelector(
        "#user-address"
    ).textContent = `${user.address.suite}, ${user.address.street}, ${user.address.city}`;
    document.querySelector("#user-company").textContent = user.company.name;
    document.querySelector("#user-profile-card").style.display = "block";
    document.querySelector("#user-error").style.display = "none";
}

function showError(message) {
    const errorBox = document.querySelector("#user-error");
    document.querySelector("#user-error-text").innerText = message;
    errorBox.style.display = "block";
}

function showLoading(isLoading) {
    const loadingBox = document.querySelector("#user-loading");
    loadingBox.style.display = isLoading ? "block" : "none";
}

function loadPosts() {
    const url = "https://jsonplaceholder.typicode.com/posts?_limit=5";
    const container = document.querySelector("#posts-container");
    container.innerHTML = "<p>Đang tải posts...</p>";

    // lấy posts trước
    sendRequest("GET", url, (err, posts) => {
        if (err) {
            container.innerHTML = `<p class="error">Lỗi tải posts: ${err.message}</p>`;
            return;
        }

        // rồi lấy users để map tên
        sendRequest(
            "GET",
            "https://jsonplaceholder.typicode.com/users",
            (err2, users) => {
                if (err2) {
                    container.innerHTML = `<p class="error">Lỗi tải users: ${err2.message}</p>`;
                    return;
                }

                renderPosts(posts, users);
            }
        );
    });
}

function renderPosts(posts, users) {
    const postList = document.querySelector("#posts-container");
    postList.innerHTML = posts
        .map((post) => {
            const user = users.find((u) => u.id === post.userId) || {
                name: "Unknown",
            };

            return `
      <li class="post-item" data-post-id="${post.id}" data-user-id="${
                post.userId
            }">
        <h4 class="post-title">${escapeHtml(post.title)}</h4>
        <p class="post-body">${escapeHtml(post.body)}</p>
        <p class="post-author">Tác giả: ${escapeHtml(user.name)}</p>
        <button class="show-comments-btn" data-post-id="${
            post.id
        }" data-user-id="${post.userId}">
          Xem comments
        </button>
        <div class="comments-container" id="comments-for-${post.id}"></div>
      </li>
    `;
        })
        .join("");

    toggleComments();
}

function toggleComments(users) {
    const btns = document.querySelectorAll(".show-comments-btn");
    btns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const postId = btn.getAttribute("data-post-id");
            const userId = parseInt(btn.getAttribute("data-user-id"), 10);
            loadPostComments(postId, userId, users);
        });
    });
}

function loadPostComments(postId) {
    const commentsContainer = document.querySelector(`#comments-for-${postId}`);
    commentsContainer.style.display = "block";
    commentsContainer.innerHTML = "<p>Đang tải comments...</p>";

    sendRequest(
        "GET",
        `https://jsonplaceholder.typicode.com/posts/${postId}/comments`,
        (err, comments) => {
            if (err) {
                commentsContainer.innerHTML = `<p class="error">Không tải được comments: ${err.message}</p>`;
                return;
            }
            renderComments(comments, commentsContainer);
        }
    );
}

function renderComments(comments, container) {
    const commentsHtml = comments
        .map(
            (c) => `
    <div class="comment-item">
      <div class="comment-author">${escapeHtml(c.name)}</div>
      <div class="comment-email">${escapeHtml(c.email)}</div>
      <div class="comment-body">${escapeHtml(c.body)}</div>
    </div>
  `
        )
        .join("");

    container.classList.add("show"); // dùng class .show trong CSS
    container.innerHTML = commentsHtml;
}

function escapeHtml(str) {
    if (!str) return "";
    return str
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

document.addEventListener("DOMContentLoaded", () => {
    loadPosts();
});

const todoBtn = document.querySelector("#load-todos-btn");
const todoInput = document.querySelector("#todo-user-id-input");

todoBtn.addEventListener("click", () => {
    const userId = todoInput.value.trim();
    if (userId <= 0 || userId > 10) {
        showError("Vui lòng nhập id từ 1 đến 10");
        return;
    }
    showTodoLoading(true);
    sendRequest(
        "GET",
        `https://jsonplaceholder.typicode.com/users/${userId}/todos`,
        (err, data) => {
            showTodoLoading(false);
            if (err) {
                showError("Không tải được todos");
                return;
            }
            todos = data;
            renderTodos(todos, "all");
        }
    );
});

let todos = [];
function renderTodos(todos, filter = "all") {
    const todoList = document.querySelector("#todo-list");

    const counters = updateTodoCounter(todos);
    document.querySelector("#total-todos").innerText = counters.total;
    document.querySelector("#completed-todos").innerText = counters.completed;
    document.querySelector("#incomplete-todos").innerText = counters.incomplete;

    let filteredTodos = todos;

    if (filter === "completed") {
        filteredTodos = filteredTodos.filter((todo) => todo.completed);
    } else if (filter === "incomplete") {
        filteredTodos = filteredTodos.filter((todo) => !todo.completed);
    }

    todoList.innerHTML = filteredTodos
        .map(
            (todo) => `
        <li class="todo-item ${todo.completed ? "completed" : "incomplete"}">
          <div class="todo-checkbox">${
              todo.completed
                  ? '<i class="fa-solid fa-check"></i>'
                  : '<i class="fa-solid fa-xmark"></i>'
          }</div>
          <span class="todo-text">${escapeHtml(todo.title)}</span>
        </li>
      `
        )
        .join("");
}

function updateTodoCounter(todos) {
    const total = todos.length;
    const completed = todos.filter((todo) => todo.completed).length;
    const incomplete = total - completed;

    return {
        total,
        completed,
        incomplete,
    };
}

function showTodoLoading(isLoading) {
    const loadingBox = document.querySelector("#todos-loading");
    loadingBox.style.display = isLoading ? "block" : "none";
}

//Lọc todos

const filterCompletedBtn = document.querySelector("#filter-completed");
const filterIncompleteBtn = document.querySelector("#filter-incomplete");
const filterAllBtn = document.querySelector("#filter-all");

filterCompletedBtn.addEventListener("click", () => {
    filterCompletedBtn.classList.add("active");
    filterIncompleteBtn.classList.remove("active");
    filterAllBtn.classList.remove("active");
    renderTodos(todos, "completed");
});

filterIncompleteBtn.addEventListener("click", () => {
    filterIncompleteBtn.classList.add("active");
    filterCompletedBtn.classList.remove("active");
    filterAllBtn.classList.remove("active");
    renderTodos(todos, "incomplete");
});
filterAllBtn.addEventListener("click", () => {
    filterAllBtn.classList.add("active");
    filterCompletedBtn.classList.remove("active");
    filterIncompleteBtn.classList.remove("active");
    renderTodos(todos, "all");
});
