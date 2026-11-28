

// "use client";

// import { useEffect, useMemo, useState } from "react";
// import styled from "styled-components";
// import {
//   collection,
//   doc,
//   onSnapshot,
//   updateDoc,
//   serverTimestamp,
// } from "firebase/firestore";
// import { onAuthStateChanged } from "firebase/auth";
// import { auth, db } from "@/firebaseConfig";
// import Swal from "sweetalert2";

// /* =========================
//    PRIORITY CONFIGURATION
// ========================= */

// const PRIORITIES = {
//   critical: {
//     label: "Critical",
//     order: 1,
//     color: "#ef4444",
//     background: "rgba(239,68,68,0.12)",
//   },
//   high: {
//     label: "High",
//     order: 2,
//     color: "#f97316",
//     background: "rgba(249,115,22,0.12)",
//   },
//   medium: {
//     label: "Medium",
//     order: 3,
//     color: "#eab308",
//     background: "rgba(234,179,8,0.12)",
//   },
//   low: {
//     label: "Low",
//     order: 4,
//     color: "#22c55e",
//     background: "rgba(34,197,94,0.12)",
//   },
// };

// const FILTERS = ["all", "active", "completed", "overdue"];

// /* =========================
//    DATE HELPERS
// ========================= */

// function getToday() {
//   const date = new Date();
//   const year = date.getFullYear();
//   const month = String(date.getMonth() + 1).padStart(2, "0");
//   const day = String(date.getDate()).padStart(2, "0");

//   return `${year}-${month}-${day}`;
// }

// function formatDate(dateString) {
//   if (!dateString) return "";

//   const date = new Date(`${dateString}T00:00:00`);

//   if (Number.isNaN(date.getTime())) return dateString;

//   return date.toLocaleDateString("en-US", {
//     day: "numeric",
//     month: "short",
//     year: "numeric",
//   });
// }

// function isOverdue(task) {
//   return (
//     !task.done &&
//     task.deadlineDate &&
//     task.deadlineDate < getToday()
//   );
// }

// function getPriority(task) {
//   const priority = String(task.priority || "medium").toLowerCase();

//   return PRIORITIES[priority]
//     ? priority
//     : "medium";
// }

// /* =========================
//    MAIN COMPONENT
// ========================= */

// export default function PlanOfTheDay() {
//   const [user, setUser] = useState(null);
//   const [projects, setProjects] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [filter, setFilter] = useState("all");
//   const [search, setSearch] = useState("");
//   const [savingItems, setSavingItems] = useState({});

//   /* =========================
//      AUTHENTICATION
//   ========================= */

//   useEffect(() => {
//     const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
//       setUser(currentUser);
//     });

//     return () => unsubscribe();
//   }, []);

//   /* =========================
//      REALTIME PROJECT LISTENER
//   ========================= */

//   useEffect(() => {
//     if (!user) {
//       setProjects([]);
//       setLoading(false);
//       return;
//     }

//     setLoading(true);

//     const projectsRef = collection(
//       db,
//       "users",
//       user.uid,
//       "projects"
//     );

//     const unsubscribe = onSnapshot(
//       projectsRef,
//       (snapshot) => {
//         const projectList = snapshot.docs.map((item) => ({
//           id: item.id,
//           ...item.data(),
//         }));

//         setProjects(projectList);
//         setLoading(false);
//       },
//       (error) => {
//         console.error("Projects listener error:", error);
//         setLoading(false);

//         Swal.fire({
//           title: "Unable to load projects",
//           text: "Please refresh the page and try again.",
//           icon: "error",
//           confirmButtonColor: "#2563eb",
//         });
//       }
//     );

//     return () => unsubscribe();
//   }, [user]);

//   /* =========================
//      FLATTEN ALL PROJECT TASKS
//   ========================= */

//   const allTasks = useMemo(() => {
//     const result = [];

//     projects.forEach((project) => {
//       (project.tasks || []).forEach((task) => {
//         result.push({
//           ...task,
//           projectId: project.id,
//           projectTitle: project.title || "Untitled Project",
//           project,
//         });
//       });
//     });

//     return result.sort((a, b) => {
//       // Incomplete tasks appear before completed tasks.
//       if (!!a.done !== !!b.done) {
//         return a.done ? 1 : -1;
//       }

//       // Sort by priority.
//       const priorityDifference =
//         PRIORITIES[getPriority(a)].order -
//         PRIORITIES[getPriority(b)].order;

//       if (priorityDifference !== 0) {
//         return priorityDifference;
//       }

//       // Within the same priority, overdue tasks appear first.
//       if (isOverdue(a) !== isOverdue(b)) {
//         return isOverdue(a) ? -1 : 1;
//       }

//       // Then sort by deadline.
//       if (a.deadlineDate && b.deadlineDate) {
//         return a.deadlineDate.localeCompare(b.deadlineDate);
//       }

//       if (a.deadlineDate) return -1;
//       if (b.deadlineDate) return 1;

//       return 0;
//     });
//   }, [projects]);

//   /* =========================
//      STATISTICS
//   ========================= */

//   const stats = useMemo(() => {
//     const total = allTasks.length;

//     const completed = allTasks.filter(
//       (task) => task.done
//     ).length;

//     const active = total - completed;

//     const overdue = allTasks.filter(
//       (task) => isOverdue(task)
//     ).length;

//     const critical = allTasks.filter(
//       (task) => !task.done && getPriority(task) === "critical"
//     ).length;

//     return {
//       total,
//       completed,
//       active,
//       overdue,
//       critical,
//     };
//   }, [allTasks]);

//   /* =========================
//      FILTER TASKS
//   ========================= */

//   const filteredTasks = useMemo(() => {
//     let result = [...allTasks];

//     if (filter === "active") {
//       result = result.filter((task) => !task.done);
//     }

//     if (filter === "completed") {
//       result = result.filter((task) => task.done);
//     }

//     if (filter === "overdue") {
//       result = result.filter((task) => isOverdue(task));
//     }

//     const searchValue = search.trim().toLowerCase();

//     if (searchValue) {
//       result = result.filter((task) => {
//         const searchableText = [
//           task.title,
//           task.details,
//           task.projectTitle,
//           task.priority,
//         ]
//           .join(" ")
//           .toLowerCase();

//         return searchableText.includes(searchValue);
//       });
//     }

//     return result;
//   }, [allTasks, filter, search]);

//   /* =========================
//      GROUP TASKS BY PRIORITY
//   ========================= */

//   const groupedTasks = useMemo(() => {
//     const groups = {
//       critical: [],
//       high: [],
//       medium: [],
//       low: [],
//     };

//     filteredTasks.forEach((task) => {
//       groups[getPriority(task)].push(task);
//     });

//     return groups;
//   }, [filteredTasks]);

//   /* =========================
//      UPDATE PROJECT TASKS
//      ALL CHANGES GO TO FIRESTORE
//   ========================= */

//   async function saveProjectTasks(project, tasks, savingKey) {
//     if (!user) return;

//     setSavingItems((previous) => ({
//       ...previous,
//       [savingKey]: true,
//     }));

//     try {
//       const projectRef = doc(
//         db,
//         "users",
//         user.uid,
//         "projects",
//         project.id
//       );

//       await updateDoc(projectRef, {
//         tasks,
//         updatedAt: serverTimestamp(),
//       });
//     } catch (error) {
//       console.error("Task update error:", error);

//       Swal.fire({
//         title: "Update failed",
//         text: "Unable to save this change. Please try again.",
//         icon: "error",
//         confirmButtonColor: "#2563eb",
//       });
//     } finally {
//       setSavingItems((previous) => ({
//         ...previous,
//         [savingKey]: false,
//       }));
//     }
//   }

//   /* =========================
//      TOGGLE TASK COMPLETION
//   ========================= */

//   async function toggleTask(project, task) {
//     if (!user) return;

//     const savingKey = `task-${project.id}-${task.id}`;

//     if (savingItems[savingKey]) return;

//     const updatedTasks = (project.tasks || []).map((item) =>
//       item.id === task.id
//         ? {
//             ...item,
//             done: !item.done,
//             updatedAt: new Date().toISOString(),
//           }
//         : item
//     );

//     await saveProjectTasks(
//       project,
//       updatedTasks,
//       savingKey
//     );
//   }

//   /* =========================
//      TOGGLE SUBTASK COMPLETION
//   ========================= */

//   async function toggleSubtask(project, task, subtask) {
//     if (!user) return;

//     const savingKey = `subtask-${project.id}-${task.id}-${subtask.id}`;

//     if (savingItems[savingKey]) return;

//     const updatedTasks = (project.tasks || []).map((item) => {
//       if (item.id !== task.id) return item;

//       const updatedSubtasks = (item.subtasks || []).map(
//         (subItem) =>
//           subItem.id === subtask.id
//             ? {
//                 ...subItem,
//                 done: !subItem.done,
//               }
//             : subItem
//       );

//       return {
//         ...item,
//         subtasks: updatedSubtasks,
//         updatedAt: new Date().toISOString(),
//       };
//     });

//     await saveProjectTasks(
//       project,
//       updatedTasks,
//       savingKey
//     );
//   }

//   /* =========================
//      LOADING STATE
//   ========================= */

//   if (loading) {
//     return (
//       <Page>
//         <LoadingContainer>
//           <Spinner />
//           <p>Loading your plan...</p>
//         </LoadingContainer>
//       </Page>
//     );
//   }

//   /* =========================
//      PAGE UI
//   ========================= */

//   return (
//     <Page>
//       <Header>
//         <div>
//           <Eyebrow>LIFEOS WORKSPACE</Eyebrow>
//           <PageTitle>Plan of the Day</PageTitle>
//           <PageDescription>
//             Your tasks from every project, organized by priority.
//           </PageDescription>
//         </div>

//         <DateBadge>
//           <span>Today</span>
//           <strong>
//             {new Date().toLocaleDateString("en-US", {
//               weekday: "short",
//               day: "numeric",
//               month: "short",
//               year: "numeric",
//             })}
//           </strong>
//         </DateBadge>
//       </Header>

//       {/* =========================
//           STATISTICS
//       ========================= */}

//       <StatsGrid>
//         <StatCard>
//           <StatLabel>Total Tasks</StatLabel>
//           <StatValue>{stats.total}</StatValue>
//           <StatHint>Across all projects</StatHint>
//         </StatCard>

//         <StatCard>
//           <StatLabel>Active Tasks</StatLabel>
//           <StatValue>{stats.active}</StatValue>
//           <StatHint>Still to complete</StatHint>
//         </StatCard>

//         <StatCard>
//           <StatLabel>Completed</StatLabel>
//           <StatValue>{stats.completed}</StatValue>
//           <StatHint>Successfully completed</StatHint>
//         </StatCard>

//         <StatCard $danger={stats.overdue > 0}>
//           <StatLabel>Overdue</StatLabel>
//           <StatValue $danger={stats.overdue > 0}>
//             {stats.overdue}
//           </StatValue>
//           <StatHint>Past their deadlines</StatHint>
//         </StatCard>
//       </StatsGrid>

//       {/* =========================
//           FILTERS AND SEARCH
//       ========================= */}

//       <Toolbar>
//         <FilterGroup>
//           {FILTERS.map((item) => {
//             const count =
//               item === "all"
//                 ? stats.total
//                 : item === "active"
//                 ? stats.active
//                 : item === "completed"
//                 ? stats.completed
//                 : stats.overdue;

//             return (
//               <FilterButton
//                 key={item}
//                 $active={filter === item}
//                 onClick={() => setFilter(item)}
//               >
//                 {item === "all"
//                   ? "All"
//                   : item.charAt(0).toUpperCase() + item.slice(1)}

//                 <FilterCount $active={filter === item}>
//                   {count}
//                 </FilterCount>
//               </FilterButton>
//             );
//           })}
//         </FilterGroup>

//         <SearchBox>
//           <SearchIcon>⌕</SearchIcon>
//           <SearchInput
//             value={search}
//             onChange={(event) => setSearch(event.target.value)}
//             placeholder="Search tasks or projects..."
//           />
//         </SearchBox>
//       </Toolbar>

//       {/* =========================
//           TASK GROUPS
//       ========================= */}

//       <TaskSections>
//         {Object.entries(groupedTasks).map(([priority, tasks]) => {
//           if (tasks.length === 0) return null;

//           const config = PRIORITIES[priority];

//           return (
//             <PrioritySection key={priority}>
//               <PriorityHeader>
//                 <PriorityHeading>
//                   <PriorityDot $color={config.color} />
//                   <h2>{config.label}</h2>
//                   <PriorityTotal>{tasks.length}</PriorityTotal>
//                 </PriorityHeading>
//               </PriorityHeader>

//               <TaskList>
//                 {tasks.map((task) => {
//                   const project = task.project;
//                   const overdue = isOverdue(task);
//                   const subtasks = task.subtasks || [];

//                   const completedSubtasks = subtasks.filter(
//                     (item) => item.done
//                   ).length;

//                   return (
//                     <TaskCard
//                       key={`${task.projectId}-${task.id}`}
//                       $overdue={overdue}
//                       $completed={task.done}
//                     >
//                       {/* TASK HEADER */}

//                       <TaskMain>
//                         <TaskCheckbox
//                           type="checkbox"
//                           checked={!!task.done}
//                           disabled={
//                             !!savingItems[
//                               `task-${project.id}-${task.id}`
//                             ]
//                           }
//                           onChange={() =>
//                             toggleTask(project, task)
//                           }
//                         />

//                         <TaskContent>
//                           <TaskTitleRow>
//                             <TaskTitle $completed={task.done}>
//                               {task.title}
//                             </TaskTitle>

//                             {overdue && (
//                               <OverdueBadge>
//                                 OVERDUE
//                               </OverdueBadge>
//                             )}
//                           </TaskTitleRow>

//                           {task.details && (
//                             <TaskDetails>
//                               {task.details}
//                             </TaskDetails>
//                           )}

//                           <TaskMeta>
//                             <ProjectTag>
//                               <span>◈</span>
//                               {task.projectTitle}
//                             </ProjectTag>

//                             <TypeTag>
//                               {task.type === "continuous"
//                                 ? "Continuous"
//                                 : "One-off"}
//                             </TypeTag>

//                             {task.deadlineDate && (
//                               <DeadlineTag $overdue={overdue}>
//                                 <span>◷</span>
//                                 {overdue ? "Overdue: " : "Due: "}
//                                 {formatDate(task.deadlineDate)}
//                               </DeadlineTag>
//                             )}
//                           </TaskMeta>
//                         </TaskContent>
//                       </TaskMain>

//                       {/* SUBTASKS */}

//                       {subtasks.length > 0 && (
//                         <SubtasksArea>
//                           <SubtasksHeader>
//                             <span>SUBTASKS</span>
//                             <SubtaskProgress>
//                               {completedSubtasks}/{subtasks.length} completed
//                             </SubtaskProgress>
//                           </SubtasksHeader>

//                           <SubtaskList>
//                             {subtasks.map((subtask) => {
//                               const subtaskKey =
//                                 `subtask-${project.id}-${task.id}-${subtask.id}`;

//                               return (
//                                 <SubtaskRow key={subtask.id}>
//                                   <SubtaskCheckbox
//                                     type="checkbox"
//                                     checked={!!subtask.done}
//                                     disabled={!!savingItems[subtaskKey]}
//                                     onChange={() =>
//                                       toggleSubtask(
//                                         project,
//                                         task,
//                                         subtask
//                                       )
//                                     }
//                                   />

//                                   <SubtaskTitle $completed={subtask.done}>
//                                     {subtask.title}
//                                   </SubtaskTitle>
//                                 </SubtaskRow>
//                               );
//                             })}
//                           </SubtaskList>
//                         </SubtasksArea>
//                       )}

//                       {task.done && (
//                         <CompletedLabel>
//                           <span>✓</span>
//                           Completed
//                         </CompletedLabel>
//                       )}
//                     </TaskCard>
//                   );
//                 })}
//               </TaskList>
//             </PrioritySection>
//           );
//         })}

//         {/* EMPTY STATE */}

//         {filteredTasks.length === 0 && (
//           <EmptyState>
//             <EmptyIcon>✓</EmptyIcon>

//             <h3>
//               {search
//                 ? "No matching tasks"
//                 : filter === "overdue"
//                 ? "No overdue tasks"
//                 : filter === "completed"
//                 ? "No completed tasks yet"
//                 : filter === "active"
//                 ? "All caught up!"
//                 : "No tasks found"}
//             </h3>

//             <p>
//               {search
//                 ? "Try another search term."
//                 : "Tasks added to your projects will appear here automatically."}
//             </p>
//           </EmptyState>
//         )}
//       </TaskSections>

//       <FooterNote>
//         Changes made here automatically update the original project tasks
//         and subtasks.
//       </FooterNote>
//     </Page>
//   );
// }

// /* =========================
//    STYLES
// ========================= */

// const Page = styled.main`
//   min-height: 100vh;
//   // padding-bottom: 25px;
//   // background: #080d1b;
//   color: #f8faff;

//   @media (max-width: 700px) {
//     padding: 18px 13px;
//   }
// `;

// const Header = styled.div`
//   display: flex;
//   justify-content: space-between;
//   align-items: flex-start;
//   gap: 20px;
//   margin-bottom: 28px;

//   @media (max-width: 600px) {
//     flex-direction: column;
//   }
// `;

// const Eyebrow = styled.div`
//   color: #8190ad;
//   font-size: 10px;
//   font-weight: 800;
//   letter-spacing: 2px;
//   margin-bottom: 9px;
// `;

// const PageTitle = styled.h1`
//   margin: 0;
//   font-size: clamp(25px, 4vw, 34px);
//   font-weight: 800;
//   letter-spacing: -1px;
// `;

// const PageDescription = styled.p`
//   color: #8491aa;
//   font-size: 13px;
//   margin: 9px 0 0;
// `;

// const DateBadge = styled.div`
//   background: #111a2e;
//   border: 1px solid #26334c;
//   padding: 12px 16px;
//   border-radius: 12px;
//   display: flex;
//   flex-direction: column;
//   gap: 5px;
//   flex-shrink: 0;

//   span {
//     font-size: 10px;
//     color: #8491aa;
//     text-transform: uppercase;
//     letter-spacing: 1px;
//   }

//   strong {
//     font-size: 13px;
//     color: #f8faff;
//   }
// `;

// const StatsGrid = styled.div`
//   display: grid;
//   grid-template-columns: repeat(4, minmax(0, 1fr));
//   gap: 13px;
//   margin-bottom: 25px;

//   @media (max-width: 800px) {
//     grid-template-columns: repeat(2, minmax(0, 1fr));
//   }

//   @media (max-width: 380px) {
//     gap: 8px;
//   }
// `;

// const StatCard = styled.div`
//   background: #111a2e;
//   border: 1px solid
//     ${({ $danger }) => ($danger ? "rgba(239,68,68,.35)" : "#24314a")};
//   padding: 17px;
//   border-radius: 14px;
//   min-width: 0;
// `;

// const StatLabel = styled.div`
//   color: #8794ad;
//   font-size: 11px;
//   font-weight: 600;
// `;

// const StatValue = styled.div`
//   font-size: 27px;
//   font-weight: 800;
//   margin-top: 10px;
//   color: ${({ $danger }) => ($danger ? "#f87171" : "#f8faff")};
// `;

// const StatHint = styled.div`
//   color: #687791;
//   font-size: 10px;
//   margin-top: 5px;
// `;

// const Toolbar = styled.div`
//   display: flex;
//   align-items: center;
//   justify-content: space-between;
//   gap: 14px;
//   margin-bottom: 25px;

//   @media (max-width: 850px) {
//     flex-direction: column;
//     align-items: stretch;
//   }
// `;

// const FilterGroup = styled.div`
//   display: flex;
//   flex-wrap: wrap;
//   gap: 7px;
// `;

// const FilterButton = styled.button`
//   display: flex;
//   align-items: center;
//   gap: 8px;
//   border: 1px solid ${({ $active }) => ($active ? "#3b82f6" : "#26334c")};
//   background: ${({ $active }) => ($active ? "#1d3c78" : "#111a2e")};
//   color: ${({ $active }) => ($active ? "#ffffff" : "#9aa8bf")};
//   padding: 9px 12px;
//   border-radius: 9px;
//   font-size: 11px;
//   font-weight: 700;
//   cursor: pointer;
//   transition: .2s;

//   &:hover {
//     border-color: #3b82f6;
//   }
// `;

// const FilterCount = styled.span`
//   min-width: 19px;
//   height: 19px;
//   display: grid;
//   place-items: center;
//   border-radius: 6px;
//   background: ${({ $active }) => ($active ? "#2563eb" : "#202d44")};
//   color: #ffffff;
//   font-size: 10px;
// `;

// const SearchBox = styled.div`
//   width: 290px;
//   max-width: 100%;
//   height: 40px;
//   display: flex;
//   align-items: center;
//   gap: 9px;
//   padding: 0 12px;
//   border: 1px solid #26334c;
//   background: #111a2e;
//   border-radius: 10px;

//   @media (max-width: 850px) {
//     width: 100%;
//   }
// `;

// const SearchIcon = styled.span`
//   color: #8290aa;
//   font-size: 21px;
// `;

// const SearchInput = styled.input`
//   min-width: 0;
//   width: 100%;
//   height: 100%;
//   border: none;
//   outline: none;
//   background: transparent;
//   color: #ffffff;
//   font-size: 12px;

//   &::placeholder {
//     color: #68758d;
//   }
// `;

// const TaskSections = styled.div`
//   display: flex;
//   flex-direction: column;
//   gap: 27px;
// `;

// const PrioritySection = styled.section``;

// const PriorityHeader = styled.div`
//   display: flex;
//   justify-content: space-between;
//   align-items: center;
//   margin-bottom: 12px;
// `;

// const PriorityHeading = styled.div`
//   display: flex;
//   align-items: center;
//   gap: 9px;

//   h2 {
//     font-size: 14px;
//     margin: 0;
//     font-weight: 800;
//   }
// `;

// const PriorityDot = styled.span`
//   width: 9px;
//   height: 9px;
//   border-radius: 50%;
//   background: ${({ $color }) => $color};
//   box-shadow: 0 0 10px ${({ $color }) => $color}55;
// `;

// const PriorityTotal = styled.span`
//   background: #1a263b;
//   color: #9ba9c0;
//   border-radius: 6px;
//   padding: 3px 7px;
//   font-size: 10px;
//   font-weight: 700;
// `;

// const TaskList = styled.div`
//   display: flex;
//   flex-direction: column;
//   gap: 11px;
// `;

// const TaskCard = styled.article`
//   background: #111a2e;
//   border: 1px solid
//     ${({ $overdue }) => ($overdue ? "rgba(239,68,68,.5)" : "#24314a")};
//   border-left: 3px solid
//     ${({ $overdue, $completed }) =>
//       $completed ? "#22c55e" : $overdue ? "#ef4444" : "#263b5e"};
//   border-radius: 12px;
//   padding: 16px;
//   opacity: ${({ $completed }) => ($completed ? ".72" : "1")};
//   transition: border-color .2s, opacity .2s;

//   &:hover {
//     border-color: ${({ $overdue }) =>
//       $overdue ? "#ef4444" : "#3b82f6"};
//   }
// `;

// const TaskMain = styled.div`
//   display: flex;
//   align-items: flex-start;
//   gap: 13px;
// `;

// const TaskCheckbox = styled.input`
//   width: 18px;
//   height: 18px;
//   flex-shrink: 0;
//   margin-top: 2px;
//   accent-color: #2563eb;
//   cursor: pointer;
// `;

// const TaskContent = styled.div`
//   flex: 1;
//   min-width: 0;
// `;

// const TaskTitleRow = styled.div`
//   display: flex;
//   align-items: center;
//   flex-wrap: wrap;
//   gap: 9px;
// `;

// const TaskTitle = styled.h3`
//   margin: 0;
//   font-size: 14px;
//   line-height: 1.5;
//   font-weight: 750;
//   color: ${({ $completed }) => ($completed ? "#8290a8" : "#f8faff")};
//   text-decoration: ${({ $completed }) =>
//     $completed ? "line-through" : "none"};
//   overflow-wrap: anywhere;
// `;

// const OverdueBadge = styled.span`
//   background: rgba(239,68,68,.15);
//   color: #f87171;
//   border: 1px solid rgba(239,68,68,.3);
//   padding: 3px 7px;
//   border-radius: 5px;
//   font-size: 9px;
//   font-weight: 900;
//   letter-spacing: .5px;
// `;

// const TaskDetails = styled.p`
//   margin: 7px 0 0;
//   color: #8997af;
//   font-size: 12px;
//   line-height: 1.6;
//   white-space: pre-wrap;
//   overflow-wrap: anywhere;
// `;

// const TaskMeta = styled.div`
//   display: flex;
//   align-items: center;
//   flex-wrap: wrap;
//   gap: 8px;
//   margin-top: 12px;
// `;

// const ProjectTag = styled.span`
//   display: inline-flex;
//   align-items: center;
//   gap: 5px;
//   color: #9ebdff;
//   background: rgba(59,130,246,.1);
//   padding: 5px 8px;
//   border-radius: 6px;
//   font-size: 10px;
//   font-weight: 700;

//   span {
//     font-size: 12px;
//   }
// `;

// const TypeTag = styled.span`
//   background: #202c41;
//   color: #9aa8bf;
//   padding: 5px 8px;
//   border-radius: 6px;
//   font-size: 10px;
// `;

// const DeadlineTag = styled.span`
//   display: inline-flex;
//   align-items: center;
//   gap: 5px;
//   background: ${({ $overdue }) =>
//     $overdue ? "rgba(239,68,68,.13)" : "#202c41"};
//   color: ${({ $overdue }) => ($overdue ? "#f87171" : "#9aa8bf")};
//   padding: 5px 8px;
//   border-radius: 6px;
//   font-size: 10px;
//   font-weight: ${({ $overdue }) => ($overdue ? "800" : "500")};
// `;

// const SubtasksArea = styled.div`
//   margin: 15px 0 0 31px;
//   padding: 13px 0 0;
//   border-top: 1px solid #26334a;

//   @media (max-width: 500px) {
//     margin-left: 8px;
//   }
// `;

// const SubtasksHeader = styled.div`
//   display: flex;
//   justify-content: space-between;
//   align-items: center;
//   gap: 10px;
//   margin-bottom: 10px;

//   > span {
//     color: #72819c;
//     font-size: 9px;
//     font-weight: 900;
//     letter-spacing: 1px;
//   }
// `;

// const SubtaskProgress = styled.span`
//   color: #75839c;
//   font-size: 10px;
// `;

// const SubtaskList = styled.div`
//   display: flex;
//   flex-direction: column;
//   gap: 9px;
// `;

// const SubtaskRow = styled.div`
//   display: flex;
//   align-items: center;
//   gap: 10px;
//   min-width: 0;
// `;

// const SubtaskCheckbox = styled.input`
//   width: 15px;
//   height: 15px;
//   flex-shrink: 0;
//   accent-color: #2563eb;
//   cursor: pointer;
// `;

// const SubtaskTitle = styled.span`
//   color: ${({ $completed }) => ($completed ? "#68758d" : "#c1ccdc")};
//   font-size: 11px;
//   line-height: 1.5;
//   text-decoration: ${({ $completed }) =>
//     $completed ? "line-through" : "none"};
//   overflow-wrap: anywhere;
// `;

// const CompletedLabel = styled.div`
//   display: flex;
//   align-items: center;
//   gap: 6px;
//   margin: 13px 0 0 31px;
//   color: #4ade80;
//   font-size: 10px;
//   font-weight: 800;

//   span {
//     font-size: 13px;
//   }
// `;

// const EmptyState = styled.div`
//   text-align: center;
//   padding: 65px 20px;
//   border: 1px dashed #2a3851;
//   background: #111a2e;
//   border-radius: 14px;

//   h3 {
//     margin: 14px 0 7px;
//     font-size: 16px;
//   }

//   p {
//     color: #8190a9;
//     font-size: 12px;
//     line-height: 1.6;
//   }
// `;

// const EmptyIcon = styled.div`
//   width: 48px;
//   height: 48px;
//   margin: auto;
//   display: grid;
//   place-items: center;
//   border-radius: 50%;
//   background: rgba(34,197,94,.12);
//   color: #4ade80;
//   font-size: 23px;
// `;

// const FooterNote = styled.p`
//   text-align: center;
//   color: #64738d;
//   font-size: 10px;
//   margin: 30px 0 10px;
// `;

// const LoadingContainer = styled.div`
//   min-height: 60vh;
//   display: flex;
//   flex-direction: column;
//   justify-content: center;
//   align-items: center;
//   gap: 14px;
//   color: #91a0b8;
//   font-size: 13px;
// `;

// const Spinner = styled.div`
//   width: 30px;
//   height: 30px;
//   border: 3px solid #263650;
//   border-top-color: #3b82f6;
//   border-radius: 50%;
//   animation: spin .8s linear infinite;

//   @keyframes spin {
//     to {
//       transform: rotate(360deg);
//     }
//   }
// `;






"use client";

import { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import {
  collection,
  doc,
  onSnapshot,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "@/firebaseConfig";
import Swal from "sweetalert2";

/* =========================
   PRIORITY CONFIGURATION
========================= */

const PRIORITIES = {
  critical: {
    label: "Critical",
    order: 1,
    color: "#ef4444",
    background: "rgba(239,68,68,0.12)",
  },
  high: {
    label: "High",
    order: 2,
    color: "#f97316",
    background: "rgba(249,115,22,0.12)",
  },
  medium: {
    label: "Medium",
    order: 3,
    color: "#eab308",
    background: "rgba(234,179,8,0.12)",
  },
  low: {
    label: "Low",
    order: 4,
    color: "#22c55e",
    background: "rgba(34,197,94,0.12)",
  },
};

const FILTERS = [
  "all",
  "active",
  "oneoff-active",
  "continuous-active",
  "completed",
  "overdue",
];

/* =========================
   DATE HELPERS
========================= */

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(dateString) {
  if (!dateString) return "";

  const date = new Date(`${dateString}T00:00:00`);

  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function isOverdue(task) {
  return (
    !task.done &&
    task.deadlineDate &&
    task.deadlineDate < getToday()
  );
}

function getPriority(task) {
  const priority = String(task.priority || "medium").toLowerCase();

  return PRIORITIES[priority]
    ? priority
    : "medium";
}

/* =========================
   MAIN COMPONENT
========================= */

export default function PlanOfTheDay() {
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [savingItems, setSavingItems] = useState({});

  /* =========================
     AUTHENTICATION
  ========================= */

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  /* =========================
     REALTIME PROJECT LISTENER
  ========================= */

  useEffect(() => {
    if (!user) {
      setProjects([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const projectsRef = collection(
      db,
      "users",
      user.uid,
      "projects"
    );

    const unsubscribe = onSnapshot(
      projectsRef,
      (snapshot) => {
        const projectList = snapshot.docs.map((item) => ({
          id: item.id,
          ...item.data(),
        }));

        setProjects(projectList);
        setLoading(false);
      },
      (error) => {
        console.error("Projects listener error:", error);
        setLoading(false);

        Swal.fire({
          title: "Unable to load projects",
          text: "Please refresh the page and try again.",
          icon: "error",
          confirmButtonColor: "#2563eb",
        });
      }
    );

    return () => unsubscribe();
  }, [user]);

  /* =========================
     FLATTEN ALL PROJECT TASKS
  ========================= */

  const allTasks = useMemo(() => {
    const result = [];

    projects.forEach((project) => {
      (project.tasks || []).forEach((task) => {
        result.push({
          ...task,
          projectId: project.id,
          projectTitle: project.title || "Untitled Project",
          project,
        });
      });
    });

    return result.sort((a, b) => {
      // Incomplete tasks appear before completed tasks.
      if (!!a.done !== !!b.done) {
        return a.done ? 1 : -1;
      }

      // Sort by priority.
      const priorityDifference =
        PRIORITIES[getPriority(a)].order -
        PRIORITIES[getPriority(b)].order;

      if (priorityDifference !== 0) {
        return priorityDifference;
      }

      // Within the same priority, overdue tasks appear first.
      if (isOverdue(a) !== isOverdue(b)) {
        return isOverdue(a) ? -1 : 1;
      }

      // Then sort by deadline.
      if (a.deadlineDate && b.deadlineDate) {
        return a.deadlineDate.localeCompare(b.deadlineDate);
      }

      if (a.deadlineDate) return -1;
      if (b.deadlineDate) return 1;

      return 0;
    });
  }, [projects]);

  /* =========================
     STATISTICS
  ========================= */

  const stats = useMemo(() => {
    const total = allTasks.length;

    const completed = allTasks.filter(
      (task) => task.done
    ).length;

    const active = total - completed;

    const oneOffActive = allTasks.filter(
      (task) => !task.done && task.type !== "continuous"
    ).length;

    const continuousActive = allTasks.filter(
      (task) => !task.done && task.type === "continuous"
    ).length;

    const overdue = allTasks.filter(
      (task) => isOverdue(task)
    ).length;

    const critical = allTasks.filter(
      (task) => !task.done && getPriority(task) === "critical"
    ).length;

    return {
      total,
      completed,
      active,
      oneOffActive,
      continuousActive,
      overdue,
      critical,
    };
  }, [allTasks]);

  /* =========================
     FILTER TASKS
  ========================= */

  const filteredTasks = useMemo(() => {
    let result = [...allTasks];

    if (filter === "active") {
      result = result.filter((task) => !task.done);
    }

    if (filter === "oneoff-active") {
      result = result.filter(
        (task) => !task.done && task.type !== "continuous"
      );
    }

    if (filter === "continuous-active") {
      result = result.filter(
        (task) => !task.done && task.type === "continuous"
      );
    }

    if (filter === "completed") {
      result = result.filter((task) => task.done);
    }

    if (filter === "overdue") {
      result = result.filter((task) => isOverdue(task));
    }

    const searchValue = search.trim().toLowerCase();

    if (searchValue) {
      result = result.filter((task) => {
        const searchableText = [
          task.title,
          task.details,
          task.projectTitle,
          task.priority,
        ]
          .join(" ")
          .toLowerCase();

        return searchableText.includes(searchValue);
      });
    }

    return result;
  }, [allTasks, filter, search]);

  /* =========================
     GROUP TASKS BY PRIORITY
  ========================= */

  const groupedTasks = useMemo(() => {
    const groups = {
      critical: [],
      high: [],
      medium: [],
      low: [],
    };

    filteredTasks.forEach((task) => {
      groups[getPriority(task)].push(task);
    });

    return groups;
  }, [filteredTasks]);

  /* =========================
     UPDATE PROJECT TASKS
     ALL CHANGES GO TO FIRESTORE
  ========================= */

  async function saveProjectTasks(project, tasks, savingKey) {
    if (!user) return;

    setSavingItems((previous) => ({
      ...previous,
      [savingKey]: true,
    }));

    try {
      const projectRef = doc(
        db,
        "users",
        user.uid,
        "projects",
        project.id
      );

      await updateDoc(projectRef, {
        tasks,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Task update error:", error);

      Swal.fire({
        title: "Update failed",
        text: "Unable to save this change. Please try again.",
        icon: "error",
        confirmButtonColor: "#2563eb",
      });
    } finally {
      setSavingItems((previous) => ({
        ...previous,
        [savingKey]: false,
      }));
    }
  }

  /* =========================
     TOGGLE TASK COMPLETION
  ========================= */

  async function toggleTask(project, task) {
    if (!user) return;

    const savingKey = `task-${project.id}-${task.id}`;

    if (savingItems[savingKey]) return;

    const updatedTasks = (project.tasks || []).map((item) =>
      item.id === task.id
        ? {
            ...item,
            done: !item.done,
            updatedAt: new Date().toISOString(),
          }
        : item
    );

    await saveProjectTasks(
      project,
      updatedTasks,
      savingKey
    );
  }

  /* =========================
     TOGGLE SUBTASK COMPLETION
  ========================= */

  async function toggleSubtask(project, task, subtask) {
    if (!user) return;

    const savingKey = `subtask-${project.id}-${task.id}-${subtask.id}`;

    if (savingItems[savingKey]) return;

    const updatedTasks = (project.tasks || []).map((item) => {
      if (item.id !== task.id) return item;

      const updatedSubtasks = (item.subtasks || []).map(
        (subItem) =>
          subItem.id === subtask.id
            ? {
                ...subItem,
                done: !subItem.done,
              }
            : subItem
      );

      return {
        ...item,
        subtasks: updatedSubtasks,
        updatedAt: new Date().toISOString(),
      };
    });

    await saveProjectTasks(
      project,
      updatedTasks,
      savingKey
    );
  }

  /* =========================
     LOADING STATE
  ========================= */

  if (loading) {
    return (
      <Page>
        <LoadingContainer>
          <Spinner />
          <p>Loading your plan...</p>
        </LoadingContainer>
      </Page>
    );
  }

  /* =========================
     PAGE UI
  ========================= */

  return (
    <Page>
      <Header>
        <div>
          <Eyebrow>LIFEOS WORKSPACE</Eyebrow>
          <PageTitle>Plan of the Day</PageTitle>
          <PageDescription>
            Your tasks from every project, organized by priority.
          </PageDescription>
        </div>

        <DateBadge>
          <span>Today</span>
          <strong>
            {new Date().toLocaleDateString("en-US", {
              weekday: "short",
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </strong>
        </DateBadge>
      </Header>

      {/* =========================
          STATISTICS
      ========================= */}

      <StatsGrid>
        <StatCard>
          <StatLabel>Total Tasks</StatLabel>
          <StatValue>{stats.total}</StatValue>
          <StatHint>Across all projects</StatHint>
        </StatCard>

        <StatCard>
          <StatLabel>Active Tasks</StatLabel>
          <StatValue>{stats.active}</StatValue>
          <StatHint>Still to complete</StatHint>
        </StatCard>

        <StatCard>
          <StatLabel>Completed</StatLabel>
          <StatValue>{stats.completed}</StatValue>
          <StatHint>Successfully completed</StatHint>
        </StatCard>

        <StatCard $danger={stats.overdue > 0}>
          <StatLabel>Overdue</StatLabel>
          <StatValue $danger={stats.overdue > 0}>
            {stats.overdue}
          </StatValue>
          <StatHint>Past their deadlines</StatHint>
        </StatCard>
      </StatsGrid>

      {/* =========================
          FILTERS AND SEARCH
      ========================= */}

      <Toolbar>
        <FilterGroup>
          {FILTERS.map((item) => {
            const count =
              item === "all"
                ? stats.total
                : item === "active"
                ? stats.active
                : item === "oneoff-active"
                ? stats.oneOffActive
                : item === "continuous-active"
                ? stats.continuousActive
                : item === "completed"
                ? stats.completed
                : stats.overdue;

            const label =
              item === "all"
                ? "All"
                : item === "oneoff-active"
                ? "One-off Active"
                : item === "continuous-active"
                ? "Continuous Active"
                : item.charAt(0).toUpperCase() + item.slice(1);

            return (
              <FilterButton
                key={item}
                $active={filter === item}
                onClick={() => setFilter(item)}
              >
                {label}

                <FilterCount $active={filter === item}>
                  {count}
                </FilterCount>
              </FilterButton>
            );
          })}
        </FilterGroup>

        <SearchBox>
          <SearchIcon>⌕</SearchIcon>
          <SearchInput
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tasks or projects..."
          />
        </SearchBox>
      </Toolbar>

      {/* =========================
          TASK GROUPS
      ========================= */}

      <TaskSections>
        {Object.entries(groupedTasks).map(([priority, tasks]) => {
          if (tasks.length === 0) return null;

          const config = PRIORITIES[priority];

          return (
            <PrioritySection key={priority}>
              <PriorityHeader>
                <PriorityHeading>
                  <PriorityDot $color={config.color} />
                  <h2>{config.label}</h2>
                  <PriorityTotal>{tasks.length}</PriorityTotal>
                </PriorityHeading>
              </PriorityHeader>

              <TaskList>
                {tasks.map((task) => {
                  const project = task.project;
                  const overdue = isOverdue(task);
                  const subtasks = task.subtasks || [];

                  const completedSubtasks = subtasks.filter(
                    (item) => item.done
                  ).length;

                  return (
                    <TaskCard
                      key={`${task.projectId}-${task.id}`}
                      $overdue={overdue}
                      $completed={task.done}
                    >
                      {/* TASK HEADER */}

                      <TaskMain>
                        <TaskCheckbox
                          type="checkbox"
                          checked={!!task.done}
                          disabled={
                            !!savingItems[
                              `task-${project.id}-${task.id}`
                            ]
                          }
                          onChange={() =>
                            toggleTask(project, task)
                          }
                        />

                        <TaskContent>
                          <TaskTitleRow>
                            <TaskTitle $completed={task.done}>
                              {task.title}
                            </TaskTitle>

                            {overdue && (
                              <OverdueBadge>
                                OVERDUE
                              </OverdueBadge>
                            )}
                          </TaskTitleRow>

                          {task.details && (
                            <TaskDetails>
                              {task.details}
                            </TaskDetails>
                          )}

                          <TaskMeta>
                            <ProjectTag>
                              <span>◈</span>
                              {task.projectTitle}
                            </ProjectTag>

                            <TypeTag>
                              {task.type === "continuous"
                                ? "Continuous"
                                : "One-off"}
                            </TypeTag>

                            {task.deadlineDate && (
                              <DeadlineTag $overdue={overdue}>
                                <span>◷</span>
                                {overdue ? "Overdue: " : "Due: "}
                                {formatDate(task.deadlineDate)}
                              </DeadlineTag>
                            )}
                          </TaskMeta>
                        </TaskContent>
                      </TaskMain>

                      {/* SUBTASKS */}

                      {subtasks.length > 0 && (
                        <SubtasksArea>
                          <SubtasksHeader>
                            <span>SUBTASKS</span>
                            <SubtaskProgress>
                              {completedSubtasks}/{subtasks.length} completed
                            </SubtaskProgress>
                          </SubtasksHeader>

                          <SubtaskList>
                            {subtasks.map((subtask) => {
                              const subtaskKey =
                                `subtask-${project.id}-${task.id}-${subtask.id}`;

                              return (
                                <SubtaskRow key={subtask.id}>
                                  <SubtaskCheckbox
                                    type="checkbox"
                                    checked={!!subtask.done}
                                    disabled={!!savingItems[subtaskKey]}
                                    onChange={() =>
                                      toggleSubtask(
                                        project,
                                        task,
                                        subtask
                                      )
                                    }
                                  />

                                  <SubtaskTitle $completed={subtask.done}>
                                    {subtask.title}
                                  </SubtaskTitle>
                                </SubtaskRow>
                              );
                            })}
                          </SubtaskList>
                        </SubtasksArea>
                      )}

                      {task.done && (
                        <CompletedLabel>
                          <span>✓</span>
                          Completed
                        </CompletedLabel>
                      )}
                    </TaskCard>
                  );
                })}
              </TaskList>
            </PrioritySection>
          );
        })}

        {/* EMPTY STATE */}

        {filteredTasks.length === 0 && (
          <EmptyState>
            <EmptyIcon>✓</EmptyIcon>

            <h3>
              {search
                ? "No matching tasks"
                : filter === "overdue"
                ? "No overdue tasks"
                : filter === "completed"
                ? "No completed tasks yet"
                : filter === "oneoff-active"
                ? "No active one-off tasks"
                : filter === "continuous-active"
                ? "No active continuous tasks"
                : filter === "active"
                ? "All caught up!"
                : "No tasks found"}
            </h3>

            <p>
              {search
                ? "Try another search term."
                : "Tasks added to your projects will appear here automatically."}
            </p>
          </EmptyState>
        )}
      </TaskSections>

      <FooterNote>
        Changes made here automatically update the original project tasks
        and subtasks.
      </FooterNote>
    </Page>
  );
}

/* =========================
   STYLES
========================= */

const Page = styled.main`
  min-height: 100vh;
  // padding-bottom: 25px;
  // background: #080d1b;
  color: #f8faff;

  @media (max-width: 700px) {
    padding: 18px 13px;
  }
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 28px;

  @media (max-width: 600px) {
    flex-direction: column;
  }
`;

const Eyebrow = styled.div`
  color: #8190ad;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 2px;
  margin-bottom: 9px;
`;

const PageTitle = styled.h1`
  margin: 0;
  font-size: clamp(25px, 4vw, 34px);
  font-weight: 800;
  letter-spacing: -1px;
`;

const PageDescription = styled.p`
  color: #8491aa;
  font-size: 13px;
  margin: 9px 0 0;
`;

const DateBadge = styled.div`
  background: #111a2e;
  border: 1px solid #26334c;
  padding: 12px 16px;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  flex-shrink: 0;

  span {
    font-size: 10px;
    color: #8491aa;
    text-transform: uppercase;
    letter-spacing: 1px;
  }

  strong {
    font-size: 13px;
    color: #f8faff;
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 13px;
  margin-bottom: 25px;

  @media (max-width: 800px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 380px) {
    gap: 8px;
  }
`;

const StatCard = styled.div`
  background: #111a2e;
  border: 1px solid
    ${({ $danger }) => ($danger ? "rgba(239,68,68,.35)" : "#24314a")};
  padding: 17px;
  border-radius: 14px;
  min-width: 0;
`;

const StatLabel = styled.div`
  color: #8794ad;
  font-size: 11px;
  font-weight: 600;
`;

const StatValue = styled.div`
  font-size: 27px;
  font-weight: 800;
  margin-top: 10px;
  color: ${({ $danger }) => ($danger ? "#f87171" : "#f8faff")};
`;

const StatHint = styled.div`
  color: #687791;
  font-size: 10px;
  margin-top: 5px;
`;

const Toolbar = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 25px;

  @media (max-width: 850px) {
    flex-direction: column;
    align-items: stretch;
  }
`;

const FilterGroup = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
`;

const FilterButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  border: 1px solid ${({ $active }) => ($active ? "#3b82f6" : "#26334c")};
  background: ${({ $active }) => ($active ? "#1d3c78" : "#111a2e")};
  color: ${({ $active }) => ($active ? "#ffffff" : "#9aa8bf")};
  padding: 9px 12px;
  border-radius: 9px;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: .2s;

  &:hover {
    border-color: #3b82f6;
  }
`;

const FilterCount = styled.span`
  min-width: 19px;
  height: 19px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  background: ${({ $active }) => ($active ? "#2563eb" : "#202d44")};
  color: #ffffff;
  font-size: 10px;
`;

const SearchBox = styled.div`
  width: 290px;
  max-width: 100%;
  height: 40px;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 0 12px;
  border: 1px solid #26334c;
  background: #111a2e;
  border-radius: 10px;

  @media (max-width: 850px) {
    width: 100%;
  }
`;

const SearchIcon = styled.span`
  color: #8290aa;
  font-size: 21px;
`;

const SearchInput = styled.input`
  min-width: 0;
  width: 100%;
  height: 100%;
  border: none;
  outline: none;
  background: transparent;
  color: #ffffff;
  font-size: 12px;

  &::placeholder {
    color: #68758d;
  }
`;

const TaskSections = styled.div`
  display: flex;
  flex-direction: column;
  gap: 27px;
`;

const PrioritySection = styled.section``;

const PriorityHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
`;

const PriorityHeading = styled.div`
  display: flex;
  align-items: center;
  gap: 9px;

  h2 {
    font-size: 14px;
    margin: 0;
    font-weight: 800;
  }
`;

const PriorityDot = styled.span`
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
  box-shadow: 0 0 10px ${({ $color }) => $color}55;
`;

const PriorityTotal = styled.span`
  background: #1a263b;
  color: #9ba9c0;
  border-radius: 6px;
  padding: 3px 7px;
  font-size: 10px;
  font-weight: 700;
`;

const TaskList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 11px;
`;

const TaskCard = styled.article`
  background: #111a2e;
  border: 1px solid
    ${({ $overdue }) => ($overdue ? "rgba(239,68,68,.5)" : "#24314a")};
  border-left: 3px solid
    ${({ $overdue, $completed }) =>
      $completed ? "#22c55e" : $overdue ? "#ef4444" : "#263b5e"};
  border-radius: 12px;
  padding: 16px;
  opacity: ${({ $completed }) => ($completed ? ".72" : "1")};
  transition: border-color .2s, opacity .2s;

  &:hover {
    border-color: ${({ $overdue }) =>
      $overdue ? "#ef4444" : "#3b82f6"};
  }
`;

const TaskMain = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 13px;
`;

const TaskCheckbox = styled.input`
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  margin-top: 2px;
  accent-color: #2563eb;
  cursor: pointer;
`;

const TaskContent = styled.div`
  flex: 1;
  min-width: 0;
`;

const TaskTitleRow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
`;

const TaskTitle = styled.h3`
  margin: 0;
  font-size: 14px;
  line-height: 1.5;
  font-weight: 750;
  color: ${({ $completed }) => ($completed ? "#8290a8" : "#f8faff")};
  text-decoration: ${({ $completed }) =>
    $completed ? "line-through" : "none"};
  overflow-wrap: anywhere;
`;

const OverdueBadge = styled.span`
  background: rgba(239,68,68,.15);
  color: #f87171;
  border: 1px solid rgba(239,68,68,.3);
  padding: 3px 7px;
  border-radius: 5px;
  font-size: 9px;
  font-weight: 900;
  letter-spacing: .5px;
`;

const TaskDetails = styled.p`
  margin: 7px 0 0;
  color: #8997af;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`;

const TaskMeta = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
`;

const ProjectTag = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #9ebdff;
  background: rgba(59,130,246,.1);
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 700;

  span {
    font-size: 12px;
  }
`;

const TypeTag = styled.span`
  background: #202c41;
  color: #9aa8bf;
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 10px;
`;

const DeadlineTag = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  background: ${({ $overdue }) =>
    $overdue ? "rgba(239,68,68,.13)" : "#202c41"};
  color: ${({ $overdue }) => ($overdue ? "#f87171" : "#9aa8bf")};
  padding: 5px 8px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: ${({ $overdue }) => ($overdue ? "800" : "500")};
`;

const SubtasksArea = styled.div`
  margin: 15px 0 0 31px;
  padding: 13px 0 0;
  border-top: 1px solid #26334a;

  @media (max-width: 500px) {
    margin-left: 8px;
  }
`;

const SubtasksHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;

  > span {
    color: #72819c;
    font-size: 9px;
    font-weight: 900;
    letter-spacing: 1px;
  }
`;

const SubtaskProgress = styled.span`
  color: #75839c;
  font-size: 10px;
`;

const SubtaskList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 9px;
`;

const SubtaskRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
`;

const SubtaskCheckbox = styled.input`
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  accent-color: #2563eb;
  cursor: pointer;
`;

const SubtaskTitle = styled.span`
  color: ${({ $completed }) => ($completed ? "#68758d" : "#c1ccdc")};
  font-size: 11px;
  line-height: 1.5;
  text-decoration: ${({ $completed }) =>
    $completed ? "line-through" : "none"};
  overflow-wrap: anywhere;
`;

const CompletedLabel = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 13px 0 0 31px;
  color: #4ade80;
  font-size: 10px;
  font-weight: 800;

  span {
    font-size: 13px;
  }
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 65px 20px;
  border: 1px dashed #2a3851;
  background: #111a2e;
  border-radius: 14px;

  h3 {
    margin: 14px 0 7px;
    font-size: 16px;
  }

  p {
    color: #8190a9;
    font-size: 12px;
    line-height: 1.6;
  }
`;

const EmptyIcon = styled.div`
  width: 48px;
  height: 48px;
  margin: auto;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgba(34,197,94,.12);
  color: #4ade80;
  font-size: 23px;
`;

const FooterNote = styled.p`
  text-align: center;
  color: #64738d;
  font-size: 10px;
  margin: 30px 0 10px;
`;

const LoadingContainer = styled.div`
  min-height: 60vh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 14px;
  color: #91a0b8;
  font-size: 13px;
`;

const Spinner = styled.div`
  width: 30px;
  height: 30px;
  border: 3px solid #263650;
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin .8s linear infinite;

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
`;