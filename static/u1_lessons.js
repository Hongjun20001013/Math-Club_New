/* Authoring data follows the existing lesson IDs. Each prediction is low-stakes.
   The examples below are initial states, so the graph stays free to change. */
(()=>{
 const book={};
 // Asterisks mark emphasis. Tildes mark inline TeX. @ stands for the TeX backslash.
 function chapter(id,title,hook,review,groups){
   const units=groups.map(([start,kind,short,label,goal],i)=>({i,start,kind,short,label,goal}));
   const lesson=book[id]={title,hook,review,units,pages:{}};
   return (n,kind,title,math,idea,q,choices,answer,why,steps)=>{
     lesson.pages[n]={kind,title,math,idea,q,choices,answer,why,steps};
   };
 }
 let page=chapter('1.2','Linear *functions.*','In 1.1, ~x=6~ made both sides equal 33. Now treat the right side as a rule.',['Evaluate','Find a slope','Read an intercept','Compare intervals'],[
   [3,'function','Functions','Read a function','What happens to an input?'],
   [7,'slope','Slope','Measure change','How fast does the output change?'],
   [14,'intercept','Graphs','Interpret a graph','What can a flat stretch tell you?'],
   [21,'practice','Practice','Mixed practice','Can you tell a rate from a total?']
 ]);
 page(3,'function','One input. *One output.*','h(x)=4x-9','Keep the multiplier 4. Change the last step from adding 9 to subtracting 9. Each input still gives one output.','What comes out when the input is zero?',['0','−9','4'],1,'The input term disappears. The starting output stays at −9.');
 page(4,'function','What stays *constant?*','f(x)=mx+b','In ~h(x)=4x-9~, the starting value ~b~ is −9. The rate ~m~ is 4. Equal input steps give equal output changes.','For ~h(x)=4x-9~, how much does the output change when ~x~ rises by 2?',['+4','−9','+8'],2,'Each input step adds 4. Two steps add 8, regardless of where you start.');
 page(5,'function','Keep the *negative sign.*','h(-3)=4(-3)-9','Put the entire input in parentheses. Multiply first. Then try working backward from a known output.','Predict the output before moving the input to −3.',['−21','−3','3'],0,'Four copies of −3 make −12. Another 9 down puts you at −21.');
 page(7,'slope','How steep *is steep?*','m=@dfrac{@text{rise}}{@text{run}}','The multiplier in a linear rule is its slope. To read it on a graph, compare the vertical rise with the horizontal run.','If the rise stays at 4 and the run doubles from 2 to 4, what happens to the slope?',['Doubles','Halves','Stays fixed'],1,'The rate drops from 4 ÷ 2 to 4 ÷ 4.');
 page(8,'slope','Keep the *same order.*','m=@dfrac{y_2-y_1}{x_2-x_1}','Choose a starting point and an ending point. Subtract in that order for both coordinates. The run cannot be zero.','What is the slope from ~(1,2)~ to ~(4,8)~?',['2','½','−2'],0,'The rise is 6 and the run is 3. Reversing both gives −6 divided by −3, still 2.');
 page(9,'slope','Let the line *fall.*','@Delta y=m@,@Delta x','A downward step has negative rise. A horizontal line has zero rise. In a conversion, slope connects changes in two units.','Which change gives an undefined slope?',['Zero rise only','Zero run with nonzero rise'],1,'A vertical line has zero run. Division by zero is undefined.');
 page(14,'intercept','Where does it *begin?*','f(0)=b','An unloaded spring has length even at zero load. That starting height is the y-intercept. Move it while keeping the slope fixed.','What happens when ~b~ increases by 3?',['Moves up 3','Gets steeper','Moves down 3'],0,'The starting height changes. The output gain per step stays fixed.');
 page(15,'piecewise','Read one *interval.*','@text{rate}=@dfrac{@Delta@text{amount}}{@Delta@text{time}}','On a cumulative graph the height is a total. The slope describes what happened during an interval.','A rainfall graph stays level at 2 cm. What is the rate on that stretch?',['2 cm/h','0 cm/h','1 cm/h'],1,'No new rain accumulated. Height and rate measure different things.');
 page(16,'piecewise','Which interval *wins?*','@text{average rate}=@dfrac{y_b-y_a}{b-a}','Compare each gain with its own elapsed time. A longer interval can add more rain at a slower rate.','Which interval has the greater rainfall rate?',['1 cm in 2 h','2 cm in 6 h','Same rate'],0,'One half is larger than one third. Both rates have units of centimeters per hour.');
 page(21,'practice','Name the *units first.*','C(t)=15+4t','Like a repair bill, a phone bill has a fixed part and a rate. Here you pay $15 at signup and $4 each month. Let ~t~ count months.','Which number measures dollars per month?',['15','19','4'],2,'The coefficient of time is the cost per month. The one-time fee changes the intercept.',[['At signup','C(0)=15','The setup fee is paid once.'],['After one month','C(1)=15+4=19','One monthly payment is added.'],['One more month','C(2)-C(1)=23-19=4','Subtract two totals to isolate the rate.']]);
 page(32,'slope','Read the *whole rule.*','f(x)=mx+b','Recover the slope from two points. Substitute either point to find the starting value, then test the other.','A line goes through ~(1,5)~ and ~(3,11)~. What is its intercept?',['3','2','5'],1,'The slope is 6 ÷ 2 = 3. At x = 1 the output is 5, so subtract 3 to get 2.',[['Find the rate','m=@dfrac{11-5}{3-1}=3','The order of the two points matches.'],['Undo one step','b=5-3(1)=2','Travel back from x = 1 to x = 0.'],['Test another point','f(3)=3(3)+2=11','The recovered rule passes through both points.']]);
 page=chapter('1.3','Linear equations in *two variables.*','In 1.2, a line passed through ~(1,5)~ and ~(3,11)~. Here is the same line in a new form.',['Change form','Transform a line','Compare lines','Build a model'],[
  [3,'forms','Forms','Three forms','Which form reveals what you need?'],
  [14,'shift','Shifts','Transform a line','Which changes preserve the slope?'],
  [19,'special','Lines','Special lines','Parallel or perpendicular?'],
  [25,'model','Models','Model a total','How do rates give you a total?'],
  [29,'practice','Practice','Mixed practice','Can you choose a shortcut?']
 ]);
 page(3,'forms','Does the *point fit?*','2x+3y=6','Try the same test on a new line. A pair ~(x,y)~ lies on it exactly when the two coordinates make the equation true.','Which point lies on the line?',['(0, 3)','(3, 0)','(2, 1)'],1,'Substituting (3, 0) gives 6. The other two pairs give 9 and 7.');
 page(4,'forms','One line. *Three forms.*','Ax+By=C','Use standard form to find intercepts, slope-intercept form to see the rate, or point-slope form to start from a known point.','Which information stays the same across equivalent forms?',['The points','The visible coefficients'],0,'Rewriting both sides by equivalent operations preserves every solution.');
 page(5,'forms','Group the *variables.*','Ax+By=C','Move the variable terms to one side. At least one coefficient must be nonzero. In a model, each term can count hours toward one total.','Rewrite ~y=-2x+7~ in standard form.',['2x + y = 7','−2x + y = 7','2x − y = 7'],0,'Add 2x to both sides. The same ordered pairs still work.',[['Start with the rule','y=-2x+7','The slope is −2.'],['Add the same term','2x+y=7','Both variables now appear on the left.'],['Check a point','2(1)+5=7','The point (1, 5) satisfies both forms.']]);
 page(8,'intercepts','Which coordinate *vanishes?*','3x-2y=6','Every point on the horizontal axis has height zero. Every point on the vertical axis has horizontal coordinate zero.','To find the x-intercept, what do you set to zero?',['x','y'],1,'At the x-axis, the height y is zero. The remaining coordinate tells you where you cross.');
 page(9,'intercepts','Find both *crossings.*','3x-2y=6','Read the two axis crossings. Substitute each point to check both coordinates and the sign.','What is the y-intercept?',['(0, 3)','(2, 0)','(0, −3)'],2,'Set x to zero. Dividing −2y = 6 by −2 gives y = −3.');
 page(12,'forms','Spot the *starting height.*','y=2x+3','The slope gives the change in height per unit of horizontal movement. The intercept gives the height at zero.','Where are you after moving right three units from the y-axis?',['(3, 6)','(3, 9)','(3, 5)'],1,'Start at 3 and rise 2 units three times.',[['Start on the axis','x=0@quad@Rightarrow@quad y=3','Plot (0, 3).'],['Move right one','y=2(1)+3=5','Plot (1, 5).'],['Move right three','y=2(3)+3=9','The change is 6. The final height is 9.']]);
 page(13,'forms','Anchor a *single point.*','y-y_1=m(x-x_1)','Both differences start at a known point. Multiplying the horizontal change by the slope gives the vertical change.','Use ~(2,5)~ and ~m=3~. What is the y-intercept?',['−1','1','5'],0,'Moving left two steps from (2, 5) lowers the height by 6.',[['Use the anchor','y-5=3(x-2)','Both differences refer to the given point.'],['Distribute','y-5=3x-6','Multiply both terms by 3.'],['Isolate the height','y=3x-1','At x = 2, the height is 5 again.']]);
 page(14,'shift','Slide it *without turning.*','y=2x+1','Take a new line. Add the same amount to every height. The difference between neighboring heights stays fixed.','What does adding 3 to every output change?',['Only the slope','Only the intercept','Both'],1,'Each point moves up 3, so the new intercept is 4 and the slope stays 2.');
 page(15,'forms','Plot a *second point.*','2x+3y=6','Return to ~2x+3y=6~. To trace its direction, start at ~(0,2)~, move right 3 and down 2.','Which point follows that move?',['(3, 0)','(0, 3)','(−3, 0)'],0,'Isolating y gives a slope of −2/3. Substitution at (3, 0) gives 6.');
 page(16,'shift','Reflect the *input.*','f(-x)=-2x+1','Return to ~f(x)=2x+1~. Replacing ~x~ by ~-x~ reflects across the y-axis. Negating the output gives ~-f(x)=-2x-1~, a reflection across the x-axis.','Which reflection keeps the point ~(0,1)~ fixed?',['Across x','Across y'],1,'The y-axis is fixed when the sign of x changes. A reflection across x would send the height 1 to −1.');
 page(19,'special','Same direction *or a turn?*','y=mx+b','Compare slopes first. Lines with the same finite slope and different intercepts are parallel. Identical equations trace the same line.','Two lines have slope 2 and intercepts 1 and 4. How often do they meet?',['Never','Once','Everywhere'],0,'Their vertical separation remains 3 for every input.');
 page(20,'special','Make a *right angle.*','m_1m_2=-1','For nonvertical perpendicular lines, take the negative reciprocal. A vertical line and a horizontal line are perpendicular too.','Which slope is perpendicular to ~-@frac23~?',['−3/2','2/3','3/2'],2,'The product of −2/3 and 3/2 is −1.');
 page(25,'model','Which cost *stays fixed?*','C=50x+200','The intercept and slope now have units. A workshop pays $200 to set up and $50 for each of ~x~ items.','How much does it cost to make nothing under this model?',['$0','$50','$200'],2,'At zero items the variable cost is zero and the setup fee remains.');
 page(26,'model','Work back *from a budget.*','C=50x+200','Subtract the setup fee, then divide by the cost per item. In the next problem, the starting amount and each addition measure salt.','A total of $500 pays for how many items?',['6','10','14'],0,'Subtract the setup cost to get $300. At $50 per item that buys six items.');
 page(29,'practice','Choose the *useful form.*','4x+2y=10','To compare two directions, make the slope visible first.','What slope is perpendicular to this line?',['−2','½','2'],1,'The slope is −2. Take the negative reciprocal to get 1/2.',[['Isolate the y term','2y=-4x+10','Subtract 4x from both sides.'],['Read the slope','y=-2x+5','Divide every term by 2.'],['Test the product','(-2)@left(@tfrac12@right)=-1','The slopes give a right angle.']]);
 page(40,'forms','One line, *many clues.*','2x+3y=6','Find two intercepts and then recover the slope by moving from one crossing to the other.','What is the slope?',['−3/2','−2/3','2/3'],1,'From (0, 2) to (3, 0), the rise is −2 and the run is 3.');

 page=chapter('1.4','Systems of *linear equations.*','In 1.3, we found two points on ~2x+3y=6~. Add a second line and test the same points again.',['Eliminate','Count solutions','Model two totals','Use a parameter'],[
  [3,'solve','Solve','Solve a system','What makes an ordered pair work?'],
  [13,'cases','Solutions','Count solutions','How many points are shared?'],
  [19,'model','Models','Model two totals','Can two receipts reveal two prices?'],
  [21,'practice','Practice','Mixed practice','Which condition determines a parameter?']
 ]);
 page(3,'solve','Find a *shared point.*','y=2x+1@qquad y=-x+4','On these new lines, each input gives two heights. A solution is one point where both heights agree.','At ~x=0~, do both rules agree?',['Yes','No'],1,'Their starting heights are 1 and 4. Move to a different input to find a match.');
 page(4,'solve','Both rules *must work.*','(x,y)=(0,1)','Keep the same input, zero. Compare the proposed height of 1 with the height each rule requires.','Does this point solve the system?',['Yes','No'],1,'One true equation is insufficient. Check both coordinates in every equation.');
 page(5,'solve','Read the *intersection.*','2x+1=-x+4','At an intersection, the two expressions equal the same value. Set them equal and solve for the input.','For the original lines, what is the common height?',['1','3','4'],1,'Adding x to each side gives 3x = 3, so x = 1. Both rules now give y = 3.');
 page(6,'solve','Replace a *variable.*','y=3x+2@qquad 2x+y=16','We just matched two expressions for ~y~. Here only one rule isolates ~y~. Use that entire expression in the other equation.','Which equation has only one variable and preserves the system?',['2x + 3x + 2 = 16','2x + 3x = 16'],0,'Substitute the whole expression, including the constant.',[['Substitute','2x+(3x+2)=16','Both expressions represent the same y.'],['Collect and solve','5x=14@quad@Rightarrow@quad x=@tfrac{14}{5}','Subtract 2, then divide by 5.'],['Check both rules','y=@tfrac{52}{5},@quad @tfrac{28+52}{5}=16','Substitute into the first rule and verify the second.']]);
 page(7,'solve','Make a term *disappear.*','@begin{aligned}3x+2y&=16@@5x-2y&=4@end{aligned}','You can also remove a variable by adding equations. Look for equal and opposite coefficients in one column.','After adding, which equation remains?',['8x = 12','8x = 20','2x = 20'],1,'Add the constants on the right just as you added the terms on the left.',[['Cancel the opposites','(3x+5x)+(2y-2y)=16+4','Every common solution satisfies the sum.'],['Keep the fraction','8x=20@quad@Rightarrow@quad x=@dfrac52','Twenty divided by eight is two and a half.'],['Substitute and verify','y=@tfrac{17}4,@quad @tfrac{25}2-@tfrac{17}2=4','Use the first rule to find y. It also passes the second rule.']]);
 page(13,'cases','How many *meetings?*','y=m_1 x+b_1@qquad y=m_2 x+b_2','The last pair of equations traced one line. For two nonvertical lines, compare slopes first. Different slopes guarantee one meeting point.','If the slopes match, what else must match for infinitely many solutions?',['Intercepts','Nothing else'],0,'With equal slopes the two intercepts decide whether there is one line or two parallel lines.');
 page(14,'cases','What if both variables *cancel?*','0=0@qquad@text{or}@qquad0=5','With nondegenerate linear equations, eliminating a variable may remove both. The remaining statement tests whether the rules agree.','If equivalent elimination steps lead to ~0=5~, how many solutions are there?',['None','One','Infinitely many'],0,'A contradiction is never true. An identity instead leaves every point on the remaining line.');
 page(19,'model','Two receipts. *Two prices.*','2x+3y=54@qquad3x+2y=56','Two adults and three students pay $54. Three adults and two students pay $56. Let ~x~ be the adult price and ~y~ the student price.','Compared with the first receipt, what does the extra $2 buy?',['One more ticket','An upgrade to adult'],1,'Both receipts cover five people. One student ticket was replaced by one adult ticket.');
 page(20,'model','Subtract the *receipts.*','x-y=2','Subtract the $54 receipt from the $56 receipt. Each adult pays $2 more. Treat the first order as five student tickets plus two upgrades.','What is the student price?',['$10','$11','$12'],0,'Five student tickets cost $54 − $4 = $50. Students pay $10 each and adults pay $12. Can you verify the second receipt?');
 page(21,'practice','Free to choose *a value?*','2x+y=8','The receipts fixed two prices. When two equations describe the same line, a parameter can name all the pairs that work.','Let ~x=t~. Which expression gives ~y~?',['8 + 2t','8 − 2t','4 − t'],1,'Substitute t for x and subtract twice that input.',[['Choose the input','x=t','Any real number can be chosen.'],['Find the height','y=8-2t','The height now depends on t.'],['Check all inputs','2t+(8-2t)=8','The equation holds for every real t.']]);
 page=chapter('1.5','Linear *inequalities.*','In 1.4, adults paid $12 and students paid $10. Now the theater has 200 seats. Let ~a~ count adults and ~s~ count students.',['Reverse the sign','Draw a boundary','Find the overlap','Model a limit'],[
  [3,'one','Signs','Compare values','When must a sign reverse?'],
  [7,'two','Regions','Shade a region','Does the boundary count?'],
  [10,'system','Systems','Combine constraints','Which points satisfy both rules?'],
  [16,'model','Models','Translate a limit','What quantity is actually limited?'],
  [24,'practice','Practice','Mixed practice','Can one test point decide?']
 ]);
 page(3,'one','One answer *or a range?*','-3x+2@le 8','A seat limit allows many group sizes. Start with a limit on one variable. Test a value before solving for the whole range.','Does ~x=0~ work in the original inequality?',['Yes','No'],0,'The left side becomes 2, which is at most 8.');
 page(4,'endpoint','Does the edge *count?*','x>2','A strict sign excludes equality. A sign with a bar includes it. The endpoint changes even if the shaded direction stays the same.','Which condition lets 2 in?',['x > 2','x ≥ 2'],1,'Substitute 2 to check the edge. Equality is allowed only by the second sign.');
 page(5,'one','Why does the sign *reverse?*','-3x+2@le8@quad@Rightarrow@quad -3x@le6','Dividing by a negative mirrors the order of numbers. Compare ~2<5~ with ~-2>-5~.','What follows when you divide by −3?',['x ≤ −2','x ≥ −2','x ≥ 2'],1,'Zero satisfied the original inequality. Only x ≥ −2 keeps it and puts the boundary at −2.');
 page(6,'endpoint','An open *or closed dot?*','x>2','Start at 2. Shade right for larger values. Leave the dot open to exclude the endpoint.','Which point is in the shaded ray?',['2','1.9','2.1'],2,'Compare each number with 2. The endpoint itself fails a strict inequality.');
 page(7,'two','From a line *to a region.*','y<2x+1','On a number line the boundary was a point. With two variables it can be a line. The inequality selects a side.','Does a point exactly on this line qualify?',['Yes','No'],1,'The strict sign asks for less. Draw the boundary dashed.');
 page(8,'two','Pick a *test point.*','Ax+By<C','Draw the equality first. Choose a point off that boundary and test it. If true, shade its side. If false, shade the other side.','When should you avoid testing the origin?',['When it is on the line','When the line slopes down'],0,'A point on the boundary cannot distinguish the two open sides.');
 page(9,'two','Which side *wins?*','y<2x+1','At ~x=0~, the boundary is one unit above the origin. Test whether height zero is allowed.','Does the shaded side include the origin?',['Yes','No'],0,'Zero is less than one. Shade below the dashed line.');
 page(10,'system','Both conditions, *at once.*','y@le 2x+3@qquad y>-x+1','In 1.4 a solution had to satisfy both equations. Here a point must pass both comparisons. Look for the overlap.','At ~x=0~, which height works?',['0','1','2'],2,'At x = 0 the height must be greater than 1 and at most 3.');
 page(11,'system','Check each *boundary.*','1<y@le3@quad@text{when }x=0','A solid line permits equality in its own rule. A point on it must still satisfy the other rule.','Does ~(0,3)~ satisfy the original system?',['Yes','No'],0,'It meets the upper boundary and is strictly above the lower one.');
 page(16,'model','What does *at most* mean?','a+s@le200','Return to the theater. Count adults ~a~ and students ~s~. Each person uses one seat. Both counts must be nonnegative integers.','Do 120 adults and 80 students fit?',['Yes','No'],0,'All 200 seats are filled. At most includes equality.');
 page(17,'model','Count seats *or dollars?*','a+s@le200','Keep the same theater. Adults pay $12 each and students pay $10 each. Choose the units you need before writing a limit.','What does ~12a+10s~ measure?',['People','Ticket revenue'],1,'At 120 adults and 80 students, the count is 200 seats and revenue is $2,240. For a shipment, ask what each item weighs.');
 page(24,'practice','Look for *one failure.*','y@le2x+3@qquad y>-x+1','For each proposed point, test the simpler rule first. A single failed rule eliminates the point.','Does ~(0,1)~ qualify?',['Yes','No'],1,'It lies on the excluded lower boundary, even though it passes the upper test.',[['Test the first rule','1@le 2(0)+3','The first condition holds.'],['Test the strict rule','1> -0+1@quad@text{is false}','Equality fails a strict comparison.'],['Try a nearby point','1<2@le3','The point (0, 2) satisfies both rules.']]);
 // Readiness questions never enter practice, grading or classroom records.
 book['1.2'].recall={
   q:'What does ~4x+9~ give when the input rises to 7?',
   choices:['28','34','37'],answer:2,
   prompt:'The input went up by 1. How much does the term 4x grow?',
   why:'4 × 7 + 9 = 37. One input step added 4 to the output. That is the rate.'
 };
 book['1.3'].recall={
   q:'What is the slope of ~3x-y=-2~?',
   choices:['−3','3','2'],answer:1,
   prompt:'Add y to both sides, then add 2. Which number multiplies x?',
   why:'Writing y = 3x + 2 reveals the same slope, 3. Every point stays put.'
 };
 book['1.4'].recall={
   q:'Which intercept also satisfies ~x+y=3~?',
   choices:['(0, 2)','(3, 0)','Both'],answer:1,
   prompt:'Add the two coordinates of each point. Which sum equals 3?',
   why:'3 + 0 = 3. The point (3, 0) lies on both lines, so it solves the system.'
 };
 book['1.5'].recall={
   q:'Which rule includes every group that fits?',
   choices:['a + s ≤ 200','a + s = 200','12a + 10s ≤ 200'],answer:0,
   prompt:'A half-full theater also fits. Does a more expensive ticket use extra seats?',
   why:'Each ticket uses one seat. The total can equal 200 or be smaller.'
 };

 // Keep the original task visible while practicing the one new operation.
 book['1.2'].pages[5].bridge={
   label:'Work backward from zero',
   q:'At an x-intercept the output is zero. For ~h(x)=4x-9~, which input works?',
   choices:['0','9/4','−9'],answer:1,
   prompt:'Set 4x − 9 equal to zero. Undo the subtraction before dividing.',
   why:'4x = 9 gives x = 2.25. Next, add the two rules first, then set their sum to zero.'
 };
 book['1.3'].pages[26].bridge={
   label:'From a budget to a mixture',
   q:'A 2 L mixture is 20% salt by volume. How much of it is salt?',
   choices:['0.2 L','0.4 L','2.2 L'],answer:1,
   prompt:'Turn 20% into a decimal. Multiply that fraction by the whole volume.',
   why:'2 × 0.20 = 0.4 L of salt. In a blend, add the salt amounts and use the combined volume for the target.'
 };
 book['1.4'].pages[20].bridge={
   label:'Test the other receipt',
   q:'Swap a student ticket for an adult ticket. What changes?',
   choices:['Seats only','Cost only','Both'],answer:1,
   prompt:'Did the group add another person? Which ticket costs more?',
   why:'3 × $12 + 2 × $10 = $56. The upgrade adds $2. Both groups use five seats.'
 };
 book['1.5'].pages[17].bridge={
   label:'Change the limit to weight',
   q:'A truck carries boxes of 2 kg and 5 kg. For counts ~a~ and ~b~, what is the load in kilograms?',
   choices:['a + b','2a + 5b','5a + 2b'],answer:1,
   prompt:'Which weight belongs to the first count? Multiply each count by its own weight.',
   why:'2a + 5b measures kilograms. Compare it with the weight limit and keep only whole boxes.'
 };
 // First miss on a prediction. Leave the final calculation to the learner.
 const prompts={
   '1.2':{
    3:'Replace x by 0. Which term is still there?',
    4:'Make two separate moves of one unit. How much does each move add?',
    5:'Find the product first. Are you moving left or right when you subtract 9?',
    7:'Imagine sharing the same climb over twice the distance.',
    8:'Start at (1, 2). Which of the two changes is vertical?',
    9:'Which part of the fraction cannot equal zero?',
    14:'Compare the outputs at 0 and 1, before and after adding 3.',
    15:'Subtract the starting height from the final height for that flat stretch.',
    16:'Compare how long it takes each interval to collect one centimeter.',
    21:'Compare the bill after one month with the bill after two months.',
    32:'Find the rise per unit, then step back from x = 1 to x = 0.'
   },
   '1.3':{
    3:'Try each x in the first term and each y in the second. Does the sum equal 6?',
    4:'If a point works in the first form, try it in the other two.',
    5:'Which term can you add to both sides to cancel the negative term?',
    8:'Draw a point on the horizontal axis. How high above that axis is it?',
    9:'Put x = 0. Check the sign of the coefficient that remains.',
    12:'The rise is measured from your starting height. Where did you start?',
    13:'How many steps left take you from x = 2 to the vertical axis?',
    14:'Do two neighboring outputs get closer together when both increase by 3?',
    15:'Change the two coordinates separately. Right adds to x, down subtracts from y.',
    16:'Picture the mirror passing through the fixed point. Which axis contains it?',
    19:'Compare the vertical gap at x = 0 and x = 10.',
    20:'Multiply your choice by the original slope. Check both the size and sign.',
    25:'Put zero items into the cost rule. Is the setup fee still due?',
    26:'Set aside the setup fee before counting how many items you can afford.',
    29:'Isolate y before taking the negative reciprocal.',
    40:'Find the change in height as you move from the vertical axis to the horizontal axis.'
   },
   '1.4':{
    3:'Evaluate the two rules separately at zero and compare the constants.',
    4:'Substitute the same input into the second rule. Does it give the proposed height?',
    5:'Check what the question asks. The input and height are different coordinates.',
    6:'Circle all the terms that replace y. Did you copy the constant?',
    7:'Add only the right-hand sides. Then check which variable is left.',
    13:'Compare the two heights at x = 0. Can a line coincide everywhere if those heights differ?',
    14:'Can any choice for x or y make that final statement true?',
    19:'Count the tickets on each receipt before comparing prices.',
    20:'Two tickets include the extra charge. Remove both upgrades before dividing by five.',
    21:'Replace x by t and undo the addition on the left.'
   },
   '1.5':{
    3:'Evaluate just the left side at zero, then compare it with 8.',
    4:'Substitute the endpoint. Which symbol permits equality?',
    5:'Test x = 0 in the original and in your proposed solution. Should they agree?',
    6:'Compare each candidate with the endpoint. Is equality allowed?',
    7:'Substitute a point on the boundary. Can a number be strictly less than itself?',
    8:'A useful test point lies on exactly one side. What happens if the origin lies on the boundary?',
    9:'Substitute x = 0 and y = 0. Compare the two remaining numbers.',
    10:'Substitute x = 0 in both inequalities. Pay attention to the strict symbol.',
    11:'Check equality in the first rule and a strict comparison in the second.',
    16:'Add the two counts. Does “at most” allow a full theater?',
    17:'Write the units for each factor. What remains after people cancel?',
    24:'Try the strict inequality first. Is equality enough?'
   }
 };
 for(const [key,lesson] of Object.entries(book)){
   for(const [index,frame] of Object.entries(lesson.pages))frame.prompt=prompts[key][index];
 }
 window.UnitLessons=book;
})();
