+++
title = "How a task became a row in MeowTodo"
description = "A 2020 WeChat mini-program, revisited through the public README and homepage template."
label = "GitHub technical note"
series = "Interfaces and data"
date = "2020-07"
date_label = "Jul 2020 · Public code archive"
topics = ["interfaces", "data", "hci", "open-source"]
+++

I wrote the homepage list template for MeowTodo, a WeChat mini-program I worked on in 2020. The README describes how we wanted to sort tasks. The template shows which fields the homepage actually read. [Project README](https://github.com/Hikohikoyan/MeowTodoList/blob/08ec456dc3967e46b3edda4dd336c4b9040659a4/README.md#L4-L17) · [Homepage template](https://github.com/Hikohikoyan/MeowTodoList/blob/08ec456dc3967e46b3edda4dd336c4b9040659a4/miniprogram/pages/index/index.wxml#L4-L28)

## What goes into a row

Each list record wraps an `item`. The template puts the task name and priority stars on the left, then shows the group and due date on the right. The value of `important` supplies the star count. Changing the group on a sample task should change only the group label. The sample records in the page were enough to inspect that layout before connecting an endpoint. [Sample data in the page](https://github.com/Hikohikoyan/MeowTodoList/blob/08ec456dc3967e46b3edda4dd336c4b9040659a4/miniprogram/pages/index/index.js#L11-L55)

## Where ordering belongs

The README puts time until the deadline first, followed by urgency, importance, and when the task was added. The public template loops through the rows in the order it receives them. The source shows how a record becomes a visible row. Checking the proposed sort across the entire app would need its own inputs and expected output.

## The first tests I would write today

I would start with two fictional tasks due at the same time, check the second sort criterion, then change only importance in another pair. An empty list, a missing due date, and a star count outside the expected range would exercise the page separately. I could then check the order without opening the UI, or look at one row on a narrow screen.
