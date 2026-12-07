window.addEventListener("DOMContentLoaded", function () {
    const input = document.querySelector("#taskInput");
    const addButton = document.querySelector("#push");
    const tasksContainer = document.querySelector("#tasks");
    const taskCount = document.querySelector("#taskCount");

    const trashIcon = `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"></path>
        </svg>
    `;

    function updateTaskCount() {
        const count = tasksContainer.querySelectorAll(".task").length;
        const word = count === 1 ? "задача" : (count >= 2 && count <= 4 ? "задачи" : "задач");
        taskCount.textContent = `${count} ${word}`;
    }

    function addTask() {
        const taskText = input.value.trim();

        if (taskText.length === 0) {
            alert("Введите описание задачи.");
            input.focus();
            return;
        }

        const emptyState = document.querySelector("#emptyState");
        if (emptyState) {
            emptyState.remove();
        }

        const task = document.createElement("div");
        task.className = "task";

        const text = document.createElement("span");
        text.textContent = taskText;

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete";
        deleteButton.type = "button";
        deleteButton.title = "Удалить задачу";
        deleteButton.setAttribute("aria-label", "Удалить задачу");
        deleteButton.innerHTML = trashIcon;

        deleteButton.addEventListener("click", function () {
            task.remove();

            if (tasksContainer.querySelectorAll(".task").length === 0) {
                const message = document.createElement("p");
                message.className = "empty-state";
                message.id = "emptyState";
                message.textContent = "Пока здесь пусто. Добавьте свою первую задачу!";
                tasksContainer.appendChild(message);
            }

            updateTaskCount();
        });

        task.append(text, deleteButton);
        tasksContainer.appendChild(task);

        input.value = "";
        input.focus();
        updateTaskCount();
    }

    addButton.addEventListener("click", addTask);

    input.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
            addTask();
        }
    });

    updateTaskCount();
});
