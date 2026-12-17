// Shared by the giews pages.
export const $ = (id) => document.getElementById(id);
export const fmt = (n) => Number(n).toLocaleString("en-US");
export const DEFAULT_USER = "xkaper001";
export const USERNAME = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
export const calm = matchMedia("(prefers-reduced-motion: reduce)");

// Snippets always point at the live site, even when the page runs locally.
export const host = ["localhost", "127.0.0.1"].includes(location.hostname)
	? "https://giews.xkaper.dev"
	: location.origin;

/** The badge URL path for a user and template; the terminal default needs no name. */
export const badgePath = (user, template) =>
	template === "terminal" ? user : `${user}/${template}`;

/** Every template's name, title and category, from the Worker. */
export async function loadTemplates() {
	const response = await fetch("/api/templates");
	if (!response.ok) throw new Error(`templates: ${response.status}`);
	return (await response.json()).templates;
}

const copyTimers = new WeakMap();

export async function copy(text, button, done) {
	try {
		await navigator.clipboard.writeText(text);
		const before = button.dataset.label ?? button.textContent;
		button.dataset.label = before;
		button.classList.add("is-done");
		if (done) button.textContent = done;
		clearTimeout(copyTimers.get(button));
		copyTimers.set(
			button,
			setTimeout(() => {
				button.classList.remove("is-done");
				if (done) button.textContent = before;
			}, 1500),
		);
	} catch {
		$("status").textContent = "Copying didn't work here. Select the text and copy it instead.";
	}
}

// Fade sections in as they come into view. Once shown, the reveal class is dropped
// so its staggered timing doesn't slow down hover effects later.
export function revealOnScroll(root = document) {
	const reveals = root.querySelectorAll(".reveal");
	for (const node of reveals) {
		node.addEventListener("transitionend", function done(event) {
			if (event.target !== node || event.propertyName !== "opacity") return;
			node.classList.remove("reveal", "is-in");
			node.removeEventListener("transitionend", done);
		});
	}
	if ("IntersectionObserver" in window && !calm.matches) {
		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					entry.target.classList.add("is-in");
					observer.unobserve(entry.target);
				}
			},
			{ threshold: 0.12 },
		);
		for (const node of reveals) observer.observe(node);
	} else {
		for (const node of reveals) node.classList.remove("reveal");
	}
}

// Show the repo's star count beside the Star button when GitHub answers.
export async function loadStars() {
	try {
		const response = await fetch("https://api.github.com/repos/xkaper001/giews");
		if (!response.ok) return;
		const { stargazers_count: stars } = await response.json();
		if (typeof stars !== "number") return;
		$("stars").textContent = fmt(stars);
		$("stars").hidden = false;
	} catch {
		// The button still works without a count.
	}
}
