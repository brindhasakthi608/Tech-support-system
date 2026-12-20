"use strict";

/* TECH SUPPORT SYSTEM - FRONTEND JAVASCRIPT */

const $ = id => document.getElementById(id);

const STORAGE_KEY = "techSupportFinalData";
const SESSION_KEY = "techSupportFinalSession";

const STATUSES = ["Open", "In Progress", "Resolved", "Escalated"];

function loadData() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

        if (saved && Array.isArray(saved.users)) {
            return {
                users: saved.users,
                agents: saved.agents || [],
                tickets: saved.tickets || [],
                feedback: saved.feedback || []
            };
        }
    } catch (error) {
        console.error(error);
    }

    return {
        users: [{
            name: "Admin",
            email: "admin@support.com",
            password: "admin123",
            role: "Admin"
        }],
        agents: [
            { name: "Alex", email: "alex@support.com" },
            { name: "Priya", email: "priya@support.com" }
        ],
        tickets: [],
        feedback: []
    };
}

let data = loadData();
let currentUser = null;

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function notify(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.style.display = "block";

    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => {
        toast.style.display = "none";
    }, 2500);
}

function agentName(email) {
    const agent = data.agents.find(
        item => item.email === email
    );
    return agent ? agent.name : "Unassigned";
}

/* LOGIN / REGISTER */

$("showRegister").addEventListener("click", event => {
    event.preventDefault();
    $("loginForm").classList.add("hidden");
    $("registerForm").classList.remove("hidden");
});

$("showLogin").addEventListener("click", event => {
    event.preventDefault();
    $("registerForm").classList.add("hidden");
    $("loginForm").classList.remove("hidden");
});

$("loginForm").addEventListener("submit", event => {
    event.preventDefault();

    const email = $("loginEmail").value.trim().toLowerCase();
    const password = $("loginPassword").value;

    const user = data.users.find(item =>
        item.email.toLowerCase() === email &&
        item.password === password
    );

    if (!user) {
        notify("Invalid email or password");
        return;
    }

    loginUser(user);
});

$("registerForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("regName").value.trim();
    const email = $("regEmail").value.trim().toLowerCase();
    const password = $("regPassword").value;

    if (password.length < 6) {
        notify("Password must contain at least 6 characters");
        return;
    }

    if (data.users.some(user => user.email.toLowerCase() === email)) {
        notify("Email already registered");
        return;
    }

    const user = {
        name,
        email,
        password,
        role: "Customer"
    };

    data.users.push(user);
    saveData();
    loginUser(user);
    notify("Registration successful");
});

function loginUser(user) {
    currentUser = user;
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));

    $("authScreen").classList.add("hidden");
    $("app").classList.remove("hidden");

    goTo("dashboard");
}

function logout() {
    currentUser = null;
    sessionStorage.removeItem(SESSION_KEY);

    $("app").classList.add("hidden");
    $("authScreen").classList.remove("hidden");
    $("loginForm").reset();
}

$("logoutBtn").addEventListener("click", logout);

/* NAVIGATION */

function goTo(page) {
    document.querySelectorAll(".page").forEach(section => {
        section.classList.toggle("hidden", section.id !== page);
    });

    document.querySelectorAll("#sidebar button").forEach(button => {
        button.classList.toggle("active", button.dataset.page === page);
    });

    $("sidebar").classList.remove("open");

    if (page === "createTask") resetTaskForm();

    renderAll();
}

document.querySelectorAll("#sidebar button").forEach(button => {
    button.addEventListener("click", () => {
        goTo(button.dataset.page);
    });
});

$("menuBtn").addEventListener("click", () => {
    $("sidebar").classList.toggle("open");
});

/* DARK MODE */

$("darkToggle").addEventListener("click", () => {
    document.body.classList.toggle("dark");

    $("darkToggle").textContent =
        document.body.classList.contains("dark")
            ? "Light Mode"
            : "Dark Mode";
});

/* TASK MANAGEMENT */

$("newTaskBtn").addEventListener("click", () => {
    goTo("createTask");
});

function loadAgentOptions(selected = "") {
    $("assignedAgent").innerHTML =
        '<option value="">Unassigned</option>' +
        data.agents.map(agent => `
            <option value="${escapeHTML(agent.email)}">
                ${escapeHTML(agent.name)}
            </option>
        `).join("");

    $("assignedAgent").value = selected;
}

function resetTaskForm() {
    $("taskForm").reset();
    $("editId").value = "";
    $("taskFormTitle").textContent = "Create Task";
    loadAgentOptions();
}

$("cancelTask").addEventListener("click", () => {
    resetTaskForm();
    goTo("tasks");
});

$("taskForm").addEventListener("submit", event => {
    event.preventDefault();

    const id = $("editId").value;
    const existing = data.tickets.find(ticket => ticket.id === id);

    const task = {
        id: id || "TASK-" + Date.now(),
        subject: $("subject").value.trim(),
        customer: $("customerName").value.trim(),
        email: $("customerEmail").value.trim().toLowerCase(),
        priority: $("priority").value,
        agent: $("assignedAgent").value,
        status: $("taskStatus").value,
        description: $("description").value.trim(),
        created: existing ? existing.created : new Date().toISOString()
    };

    if (existing) {
        Object.assign(existing, task);
        notify("Task updated successfully");
    } else {
        data.tickets.unshift(task);
        notify("Task created successfully");
    }

    saveData();
    resetTaskForm();
    goTo("tasks");
});

function editTask(id) {
    const task = data.tickets.find(item => item.id === id);
    if (!task) return;

    goTo("createTask");

    $("taskFormTitle").textContent = "Edit Task";
    $("editId").value = task.id;
    $("subject").value = task.subject;
    $("customerName").value = task.customer;
    $("customerEmail").value = task.email;
    $("priority").value = task.priority;
    $("taskStatus").value = task.status;
    $("description").value = task.description;

    loadAgentOptions(task.agent);
}

function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    data.tickets = data.tickets.filter(task => task.id !== id);
    saveData();
    renderAll();
    notify("Task deleted");
}

function changeTaskStatus(id) {
    const task = data.tickets.find(item => item.id === id);
    if (!task) return;

    const status = prompt(
        "Enter status: Open, In Progress, Resolved, Escalated",
        task.status
    );

    if (status === null) return;

    const valid = STATUSES.find(
        item => item.toLowerCase() === status.trim().toLowerCase()
    );

    if (!valid) {
        notify("Invalid status");
        return;
    }

    task.status = valid;
    saveData();
    renderAll();
    notify("Task status updated");
}

function renderTasks() {
    const search = $("taskSearch").value.toLowerCase();
    const filter = $("taskStatusFilter").value;

    const tasks = data.tickets.filter(task => {
        const text = [
            task.id, task.subject, task.customer, task.email
        ].join(" ").toLowerCase();

        return text.includes(search) &&
            (!filter || task.status === filter);
    });

    $("taskRows").innerHTML = tasks.map(task => `
        <tr>
            <td>${escapeHTML(task.id)}</td>
            <td>${escapeHTML(task.subject)}</td>
            <td>${escapeHTML(task.customer)}</td>
            <td>${escapeHTML(task.priority)}</td>
            <td>${escapeHTML(agentName(task.agent))}</td>
            <td><span class="status">${escapeHTML(task.status)}</span></td>
            <td>
                <button class="action-btn" data-action="edit"
                    data-id="${escapeHTML(task.id)}">Edit</button>
                <button class="action-btn" data-action="status"
                    data-id="${escapeHTML(task.id)}">Status</button>
                <button class="action-btn" data-action="delete"
                    data-id="${escapeHTML(task.id)}">Delete</button>
            </td>
        </tr>
    `).join("") || '<tr><td colspan="7">No tasks found</td></tr>';
}

$("taskRows").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = button.dataset.id;

    if (button.dataset.action === "edit") editTask(id);
    if (button.dataset.action === "status") changeTaskStatus(id);
    if (button.dataset.action === "delete") deleteTask(id);
});

$("taskSearch").addEventListener("input", renderTasks);
$("taskStatusFilter").addEventListener("change", renderTasks);

/* CUSTOMER MANAGEMENT */

function renderCustomers() {
    const customers = new Map();

    data.users.filter(user => user.role === "Customer").forEach(user => {
        customers.set(user.email.toLowerCase(), {
            name: user.name,
            email: user.email,
            count: 0
        });
    });

    data.tickets.forEach(task => {
        const key = task.email.toLowerCase();

        if (!customers.has(key)) {
            customers.set(key, {
                name: task.customer,
                email: task.email,
                count: 0
            });
        }

        customers.get(key).count++;
    });

    $("customerRows").innerHTML =
        [...customers.values()].map(customer => `
            <tr>
                <td>${escapeHTML(customer.name)}</td>
                <td>${escapeHTML(customer.email)}</td>
                <td>${customer.count}</td>
            </tr>
        `).join("") || '<tr><td colspan="3">No customers found</td></tr>';
}

/* AGENT MANAGEMENT */

$("agentForm").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("agentName").value.trim();
    const email = $("agentEmail").value.trim().toLowerCase();

    if (data.agents.some(agent => agent.email.toLowerCase() === email)) {
        notify("Agent already exists");
        return;
    }

    data.agents.push({ name, email });
    saveData();

    $("agentForm").reset();
    renderAll();
    notify("Agent added successfully");
});

function removeAgent(email) {
    if (data.tickets.some(task => task.agent === email)) {
        notify("Reassign this agent's tasks before removing");
        return;
    }

    if (!confirm("Remove this agent?")) return;

    data.agents = data.agents.filter(agent => agent.email !== email);
    saveData();
    renderAll();
}

$("agentRows").addEventListener("click", event => {
    const button = event.target.closest("[data-remove-agent]");
    if (button) removeAgent(button.dataset.removeAgent);
});

function renderAgents() {
    loadAgentOptions();

    $("agentRows").innerHTML = data.agents.map(agent => {
        const count = data.tickets.filter(task => task.agent === agent.email).length;

        return `
            <tr>
                <td>${escapeHTML(agent.name)}</td>
                <td>${escapeHTML(agent.email)}</td>
                <td>${count}</td>
                <td>
                    <button class="action-btn"
                        data-remove-agent="${escapeHTML(agent.email)}">
                        Remove
                    </button>
                </td>
            </tr>
        `;
    }).join("") || '<tr><td colspan="4">No agents found</td></tr>';
}

/* LIVE CHAT - SIMULATED */

$("chatForm").addEventListener("submit", event => {
    event.preventDefault();

    const message = $("chatText").value.trim();
    if (!message) return;

    const userMessage = document.createElement("p");
    userMessage.className = "user";
    userMessage.textContent = message;

    const reply = document.createElement("p");
    reply.className = "bot";
    reply.textContent =
        "Thank you for contacting support. Your message has been received.";

    $("chatMessages").append(userMessage, reply);
    $("chatText").value = "";
    $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
});

/* FEEDBACK & SURVEYS */

$("feedbackForm").addEventListener("submit", event => {
    event.preventDefault();

    data.feedback.unshift({
        name: $("feedbackName").value.trim(),
        ticket: $("feedbackTicket").value.trim(),
        rating: Number($("rating").value),
        comment: $("feedbackComment").value.trim(),
        date: new Date().toISOString()
    });

    saveData();
    $("feedbackForm").reset();
    renderFeedback();
    notify("Feedback submitted successfully");
});

function renderFeedback() {
    $("feedbackList").innerHTML = data.feedback.map(item => `
        <div class="panel">
            <strong>${escapeHTML(item.name)}</strong>
            <p>${"★".repeat(item.rating)}${"☆".repeat(5 - item.rating)}</p>
            <p>${escapeHTML(item.comment || "No comments")}</p>
            <small>Task ID: ${escapeHTML(item.ticket || "Not provided")}</small>
        </div>
    `).join("") || "<p>No feedback submitted yet.</p>";
}

/* TICKET ANALYTICS */

function countStatus(status) {
    return data.tickets.filter(task => task.status === status).length;
}

function renderAnalytics() {
    const total = data.tickets.length;

    $("analyticsTotal").textContent = total;
    $("analyticsOpen").textContent = countStatus("Open");
    $("analyticsProgress").textContent = countStatus("In Progress");
    $("analyticsResolved").textContent = countStatus("Resolved");

    $("analyticsBars").innerHTML = STATUSES.map(status => {
        const count = countStatus(status);
        const percentage = total ? Math.round(count / total * 100) : 0;

        return `
            <div class="analytics-row">
                <div class="analytics-label">
                    <span>${escapeHTML(status)}</span>
                    <strong>${count} (${percentage}%)</strong>
                </div>
                <div class="progress-track">
                    <div class="progress-fill" style="width:${percentage}%"></div>
                </div>
            </div>
        `;
    }).join("");
}

/* SLA TRACKING - DEMO 24 HOURS */

function checkSLA(task) {
    if (task.status === "Resolved") return "Completed";

    const age = Date.now() - new Date(task.created).getTime();
    return age > 24 * 60 * 60 * 1000 ? "SLA Breached" : "Within SLA";
}

/* REPORTS */

function renderReports() {
    $("reportRows").innerHTML = data.tickets.map(task => `
        <tr>
            <td>${escapeHTML(task.id)}</td>
            <td>${escapeHTML(task.subject)}</td>
            <td>${escapeHTML(task.customer)}</td>
            <td>${escapeHTML(agentName(task.agent))}</td>
            <td>${escapeHTML(task.status)}</td>
            <td>${escapeHTML(checkSLA(task))}</td>
        </tr>
    `).join("") || '<tr><td colspan="6">No reports available</td></tr>';
}

/* CSV EXPORT */

$("exportCSV").addEventListener("click", () => {
    const headers = [
        "Task ID", "Subject", "Customer", "Email",
        "Priority", "Agent", "Status", "SLA"
    ];

    const rows = data.tickets.map(task => [
        task.id,
        task.subject,
        task.customer,
        task.email,
        task.priority,
        agentName(task.agent),
        task.status,
        checkSLA(task)
    ]);

    const cell = value =>
        '"' + String(value ?? "").replace(/"/g, '""') + '"';

    const csv = [headers, ...rows]
        .map(row => row.map(cell).join(","))
        .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "tech-support-report.csv";
    link.click();

    URL.revokeObjectURL(url);
    notify("CSV report downloaded");
});

/* PDF EXPORT */

$("exportPDF").addEventListener("click", () => {
    const reportWindow = window.open("", "_blank");

    if (!reportWindow) {
        notify("Allow pop-ups to export PDF");
        return;
    }

    const rows = data.tickets.map(task => `
        <tr>
            <td>${escapeHTML(task.id)}</td>
            <td>${escapeHTML(task.subject)}</td>
            <td>${escapeHTML(task.customer)}</td>
            <td>${escapeHTML(task.status)}</td>
            <td>${escapeHTML(checkSLA(task))}</td>
        </tr>
    `).join("");

    reportWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Tech Support Report</title>
            <style>
                body { font-family: Arial; padding: 25px; }
                h1 { color: #DC2626; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                th { background: #FEE2E2; }
            </style>
        </head>
        <body>
            <h1>Tech Support System Report</h1>
            <p>Generated: ${escapeHTML(new Date().toLocaleString())}</p>
            <table>
                <thead>
                    <tr>
                        <th>Task ID</th><th>Subject</th><th>Customer</th>
                        <th>Status</th><th>SLA</th>
                    </tr>
                </thead>
                <tbody>${rows || "<tr><td colspan='5'>No tasks</td></tr>"}</tbody>
            </table>
            <script>
                window.onload = function() { window.print(); };
            <\/script>
        </body>
        </html>
    `);

    reportWindow.document.close();
});

/* DASHBOARD */

function renderDashboard() {
    $("total").textContent = data.tickets.length;

    $("open").textContent = data.tickets.filter(task =>
        task.status === "Open" ||
        task.status === "In Progress" ||
        task.status === "Escalated"
    ).length;

    $("resolved").textContent = countStatus("Resolved");

    $("customersCount").textContent = new Set(
        data.tickets.map(task => task.email.toLowerCase())
    ).size;

    $("recentTasks").innerHTML = data.tickets.slice(0, 5).map(task => `
        <tr>
            <td>${escapeHTML(task.id)}</td>
            <td>${escapeHTML(task.subject)}</td>
            <td>${escapeHTML(task.customer)}</td>
            <td><span class="status">${escapeHTML(task.status)}</span></td>
        </tr>
    `).join("") || '<tr><td colspan="4">No tasks created yet</td></tr>';
}

/* RENDER ALL */

function renderAll() {
    renderDashboard();
    renderTasks();
    renderCustomers();
    renderAgents();
    renderFeedback();
    renderAnalytics();
    renderReports();
}

/* RESTORE SESSION */

function restoreSession() {
    try {
        const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY));

        if (saved) {
            const user = data.users.find(
                item => item.email.toLowerCase() === saved.email.toLowerCase()
            );

            if (user) {
                loginUser(user);
                return;
            }
        }
    } catch (error) {
        console.error(error);
    }

    $("authScreen").classList.remove("hidden");
    $("app").classList.add("hidden");
}

/* START */

saveData();
restoreSession();