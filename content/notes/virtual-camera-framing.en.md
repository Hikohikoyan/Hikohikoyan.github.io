+++
title = "Match the framing before comparing lenses"
description = "A virtual photography study of field of view, camera distance and what a lens comparison actually holds fixed."
label = "Technical article"
series = "Virtual cinematography"
date = "2024-03-07"
date_label = "March 2024 · Notebook record"
topics = ["simulation", "rendering", "hci"]
+++

A wide shot and a close-up can use the same lens. The useful comparison begins when the subject occupies the same amount of the frame at two different fields of view. To get that match, change the camera distance as you change the lens.

## Use the same measurement axis

Field of view depends on the sensor dimension used in the calculation. For a rectilinear camera, the angle is twice the arctangent of half that dimension divided by focal length. Record whether an engine setting measures vertical or horizontal field of view. The aspect ratio relates the two, so the same numbers can frame differently.

## Compare the space around the subject

Keep the output ratio and subject framing fixed. With a wider field of view, move closer. With a narrower field of view, move away. Compare a near edge on the subject, another object behind it and the visible space between them. When the camera moves, the proportions between those features change.

## Record the setup

Save the camera pose, field of view, aspect ratio and a reference frame together. A teammate can reproduce the shot and change a single variable to see what it does.
