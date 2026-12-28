/* TSL: przeniesione z wersji WebGL 2 */
import { struct, Fn, div, add, mul, length, vec2, vec3, float, floor, fract, If, cos, sin, step, mix, sub, normalize, max, cross, min, smoothstep, sqrt, clamp, dot, exp, pow, abs, vec4 } from 'three/tsl';
import { uO, uRo, uPix, uRp, uFr, uNa, uRq, uTm, uSg, uKs } from '../dane.js';
import { rn } from './bomby.js';
import { H } from './kafelki.js';
import { vn } from './szum.js';
import { sunSh } from './swiatlo.js';
import { sunT, irr, PI } from './atmosfera.js';


export const Bg = struct( {
	P: 'vec3',
	N: 'vec3',
	C: 'vec3',
	T: 'vec3'
}, 'Bg' );

/* liść wygina się, ale nie wydłuża: odwrotność długości łuku o składowych (c(1+ka s), z0-kb s) */

export const lukL = /*@__PURE__*/ Fn( ( [ c, z0, ka, kb ] ) => {

	return div( 6., add( 1., mul( 4., length( vec2( c.mul( add( 1., mul( .5, ka ) ) ), z0.sub( mul( .5, kb ) ) ) ) ) ).add( length( vec2( c.mul( add( 1., ka ) ), z0.sub( kb ) ) ) ) );

}, { c: 'float', z0: 'float', ka: 'float', kb: 'float', return: 'float' } );

export const bagV = /*@__PURE__*/ Fn( ( [ aV, aK, aL, aI, uZa ] ) => {

	const r_ = Bg().toVar();
	r_.get( 'P' ).assign( vec3( uO.xy, - 9.e5 ) );
	r_.get( 'N' ).assign( vec3( 0., 0., 1. ) );
	r_.get( 'C' ).assign( vec3( 0. ) );
	r_.get( 'T' ).assign( vec3( 0., 1., 1. ) );
	const s = float( aV.x ).toVar(), e = float( aV.y ).toVar(), ga = float( floor( aV.z.mul( .1 ).add( .01 ) ) ).toVar(), ty = float( aV.z.sub( ga.mul( 10. ) ) ).toVar();
	const se = float( fract( aI.w ) ).toVar(), sk = float( floor( aI.w ).mul( .01 ) ).toVar();
	const B0 = vec3( aI.xyz ).toVar();
	const ds = float( length( B0.sub( uO ) ) ).toVar(), rk = float( fract( se.mul( 57.31 ) ) ).toVar();

	If( ds.lessThan( uZa.x.mul( add( .72, mul( .28, rk ) ) ) ).or( ds.greaterThanEqual( uZa.y.mul( add( .72, mul( .28, rk ) ) ) ) ), () => {

		return r_;

	} );

	const ro = float( se.mul( 6.2832 ) ).toVar(), ca = float( cos( ro ) ).toVar(), sa = float( sin( ro ) ).toVar();
	const b2 = vec2( aK.x.mul( ca ).sub( aK.y.mul( sa ) ), aK.x.mul( sa ).add( aK.y.mul( ca ) ) ).toVar();
	const az = float( aL.x.add( ro ) ).toVar();
	const rn = float( fract( aK.w.mul( .618 ).add( se.mul( 13.7 ) ) ) ).toVar(), rl = float( fract( rn.mul( 17.3 ).add( aL.x.mul( 2.7 ) ).add( aK.z.mul( 5.1 ) ) ) ).toVar();
	const gB = float( step( .5, rn ) ).toVar();
	const hb = float( mix( 1., uRo.x, gB ) ).toVar(), zi = float( mix( uRo.y, uRo.z, gB ) ).toVar();
	const zima = float( sub( 1., zi ) ).toVar();
	const H = float( sk.mul( add( .80, mul( .34, fract( rn.mul( 7.3 ) ) ) ) ).mul( hb ) ).toVar();
	const vw = vec3( normalize( B0.sub( uO ) ) ).toVar();
	const uw = float( ds.mul( uPix ).mul( .70 ) ).toVar();
	const p = vec3( b2, 0. ).toVar(), n = vec3( 0., 0., 1. ).toVar(), c = vec3( .1 ).toVar();
	const tr = float( 0. ).toVar(), ht = float( 1. ).toVar(), wd = float( 0. ).toVar();
	const lean = vec2( vec2( cos( rn.mul( 41. ) ), sin( rn.mul( 41. ) ) ).mul( mix( .04, .10, fract( rn.mul( 7.7 ) ) ) ).mul( add( 1., zima.mul( .8 ) ) ) ).toVar();
	const dr = vec2( cos( az ), sin( az ) ).toVar();

	If( ga.lessThan( 1.5 ), () => {

		const sH = float( H ).toVar();

		If( ga.greaterThan( .5 ), () => {

			sH.assign( H.mul( .92 ) );

		} );

		const kl = vec3( 0. ).toVar();

		If( ty.lessThan( .5 ), () => {

			const z = float( s.mul( sH ) ).toVar();
			p.addAssign( vec3( lean.mul( z ), z ) );
			wd.assign( max( aL.w.mul( sub( 1., mul( .5, s ) ) ), uw ).mul( uZa.z ) );
			const sd = vec3( normalize( cross( vw, vec3( lean, 1. ) ) ) ).toVar();
			p.addAssign( sd.mul( e ).mul( wd ) );
			n.assign( normalize( vw.negate().mul( .8 ).add( sd.mul( e ).mul( .6 ) ) ) );
			c.assign( mix( mix( vec3( .170, .180, .075 ), vec3( .105, .145, .055 ), ga ), vec3( .40, .305, .165 ), zima ) );
			tr.assign( .12 );

			If( ga.greaterThan( .5 ).and( uRo.w.lessThan( .02 ) ), () => {

				wd.assign( 0. );

			} );

		} ).ElseIf( ty.lessThan( 1.5 ), () => {

			const jest = float( step( rl, mix( 1., uRp.x, zima ) ) ).toVar();

			If( ga.greaterThan( .5 ), () => {

				jest.assign( 1. );

			} );

			const z0 = float( aK.z.mul( sH ) ).toVar(), L = float( aL.z.mul( mix( .55, 1., hb ) ).mul( jest ) ).toVar(), th = float( aL.y ).toVar(), dp = float( .62 ).toVar();

			If( ga.greaterThan( .5 ), () => {

				L.assign( aL.z.mul( H ).mul( jest ) );
				dp.assign( add( .14, mul( .34, rl ).mul( rl ) ).add( zima.mul( .35 ) ) );
				z0.assign( 0. );

			} ).Else( () => {

				dp.assign( add( .45, mul( .35, rl ) ).add( zima.mul( .25 ) ) );

			} );

			const az2 = vec2( dr ).toVar();

			If( ga.lessThan( .5 ), () => {

				az2.assign( normalize( dr.add( uFr.xy.mul( add( .25, mul( .06, min( uNa.z, 14. ) ) ) ) ) ) );

			} );

			L.mulAssign( lukL( cos( th ), sin( th ), mul( 1.1, dp ), mul( 1.6, dp ) ) );
			const x = float( L.mul( cos( th ) ).mul( s.add( mul( .55, s ).mul( s ).mul( dp ) ) ) ).toVar(), z = float( L.mul( sin( th ).mul( s ).sub( dp.mul( s ).mul( s ).mul( .8 ) ) ) ).toVar();
			p.addAssign( vec3( lean.mul( z0 ), z0 ).add( vec3( az2.mul( x ), z ) ) );
			const tg = vec3( normalize( vec3( az2.mul( cos( th ) ).mul( add( 1., mul( 1.1, s ).mul( dp ) ) ), sin( th ).sub( mul( 1.6, dp ).mul( s ) ) ) ) ).toVar();
			const sd = vec3( normalize( vec3( az2.y.negate(), az2.x, mul( .35, rl.sub( .5 ) ) ) ) ).toVar();

			If( ga.greaterThan( .5 ), () => {

				sd.assign( normalize( cross( tg, vec3( az2, .2 ).add( mul( .6, vec3( sin( s.mul( 5. ).add( rl.mul( 9. ) ) ), cos( s.mul( 4. ) ), 0. ) ) ) ) ) );

			} );

			wd.assign( max( aL.w.mul( min( 1., add( .45, s.mul( 4. ) ) ) ).mul( sub( 1., s.mul( s ).mul( s ) ) ), uw.mul( .62 ).mul( step( s, .97 ) ) ).mul( uZa.z ).mul( jest ) );
			p.addAssign( sd.mul( e ).mul( wd ) );
			n.assign( normalize( cross( tg, sd ) ) );
			c.assign( mix( mix( vec3( .105, .170, .042 ), vec3( .125, .185, .078 ), ga ).mul( add( .8, mul( .5, rl ) ) ), mix( vec3( .43, .325, .165 ), vec3( .30, .215, .115 ), ga ).mul( add( .75, mul( .5, rl ) ) ), zima ) );
			tr.assign( .55 );

		} ).ElseIf( ty.lessThan( 2.5 ), () => {

			const kw = float( mix( max( uRo.w, zima ), uRo.w.add( zima.mul( .9 ) ), gB ) ).toVar();
			const L = float( aL.z.mul( smoothstep( .0, .5, kw ) ) ).toVar();
			const az2 = vec2( normalize( dr.mul( .5 ).add( uFr.xy.mul( add( .5, mul( .05, min( uNa.z, 14. ) ) ) ) ) ) ).toVar();
			const x = float( L.mul( mul( .12, s ).add( mul( .55, s ).mul( s ) ) ) ).toVar(), z = float( L.mul( mul( .95, s ).sub( mul( .42, s ).mul( s ) ) ) ).toVar();
			p.addAssign( vec3( lean.mul( sH ), sH.mul( add( .93, aK.z.mul( .07 ) ) ) ).add( vec3( az2.mul( x ), z ) ) );
			const sd = vec3( normalize( cross( vw, vec3( az2.mul( .5 ), 1. ) ) ) ).toVar();
			wd.assign( max( aL.w.mul( sin( mul( 3.1416, min( s.mul( .9 ).add( .08 ), 1. ) ) ) ), uw ).mul( step( .05, kw ) ).mul( uZa.z ) );
			p.addAssign( sd.mul( e ).mul( wd ) );
			n.assign( normalize( vw.negate().add( sd.mul( e ).mul( .5 ) ).add( vec3( 0., 0., .4 ) ) ) );
			c.assign( mix( vec3( .150, .090, .078 ), vec3( .46, .385, .290 ), zima ).mul( add( .8, mul( .4, rl ) ) ) );
			tr.assign( .7 );

		} ).Else( () => {

			const kw = float( max( uRo.w, zima.mul( .95 ) ) ).toVar();
			const z = float( sH.mul( aK.z.add( aL.z.mul( s ) ) ) ).toVar();
			p.addAssign( vec3( lean.mul( z ), z ) );
			const sd = vec3( normalize( cross( vw, vec3( lean, 1. ) ) ) ).toVar();
			wd.assign( max( aL.w, uw ).mul( uZa.z ).mul( step( .05, kw ) ).mul( min( 1., min( s, sub( 1., s ) ).mul( 14. ).add( .35 ) ) ) );
			p.addAssign( sd.mul( e ).mul( wd ) );
			n.assign( normalize( vw.negate().mul( sqrt( max( sub( 1., e.mul( e ).mul( .8 ) ), .05 ) ) ).add( sd.mul( e ).mul( .85 ) ) ) );
			c.assign( mix( vec3( .070, .036, .016 ), vec3( .145, .095, .055 ), zima.mul( .6 ).mul( rl ) ) );

		} );

		ht.assign( clamp( p.z.div( max( sk, .4 ) ), 0., 1. ) );

	} ).ElseIf( ga.lessThan( 2.5 ), () => {

		If( ty.greaterThan( 6.5 ), () => {

			const rr = float( aL.w.mul( sub( 1., mul( .42, s ).mul( s ) ) ) ).toVar();
			p.addAssign( vec3( dr.mul( rr ), s.mul( aL.z ).mul( sk ) ) );
			n.assign( normalize( vec3( dr, .35 ) ) );
			c.assign( mix( vec3( .055, .040, .026 ), vec3( .120, .092, .055 ), s.mul( s ) ) );
			ht.assign( add( .25, mul( .4, s ) ) );

		} ).Else( () => {

			const z0 = float( aK.z.mul( sk ) ).toVar(), L = float( aL.z.mul( sk ).mul( mix( .45, 1., mix( 1., uRo.x, step( .35, rl ) ) ) ) ).toVar(), dp = float( add( .55, mul( .5, rl ) ) ).toVar();
			const zz = float( mix( uRo.y, uRo.z, step( .35, rl ) ) ).toVar(), su = float( sub( 1., zz.mul( step( .10, rl ) ) ) ).toVar();
			L.mulAssign( lukL( cos( aL.y ), sin( aL.y ), mul( 1.2, dp ), mul( 1.9, dp ) ) );
			const x = float( L.mul( cos( aL.y ) ).mul( s.add( mul( .6, s ).mul( s ).mul( dp ) ) ) ).toVar(), z = float( L.mul( sin( aL.y ).mul( s ).sub( dp.mul( s ).mul( s ).mul( .95 ) ) ) ).toVar();
			p.addAssign( vec3( 0., 0., z0 ).add( vec3( dr.mul( x ), max( z, z0.negate().add( .04 ) ) ) ) );
			const tg = vec3( normalize( vec3( dr.mul( cos( aL.y ) ).mul( add( 1., mul( 1.2, s ).mul( dp ) ) ), sin( aL.y ).sub( mul( 1.9, dp ).mul( s ) ) ) ) ).toVar();
			const sd = vec3( dr.y.negate(), dr.x, 0. ).toVar();
			wd.assign( max( aL.w.mul( sub( 1., s.mul( s ) ) ), uw.mul( .62 ).mul( step( s, .97 ) ) ).mul( uZa.z ) );
			p.addAssign( sd.mul( e ).mul( wd ) );
			n.assign( normalize( cross( tg, sd ) ) );
			c.assign( mix( vec3( .100, .150, .044 ).mul( add( .75, mul( .6, rl ) ) ), vec3( .34, .245, .125 ).mul( add( .7, mul( .5, rl ) ) ), su ) );
			tr.assign( .5 );
			ht.assign( add( .35, mul( .65, s ) ) );

		} );

	} ).Else( () => {

		const li = float( uRp.y ).toVar();

		If( ty.lessThan( 4.5 ), () => {

			const rr = float( aL.z.mul( add( .55, mul( .45, li ) ) ).mul( add( .8, mul( .4, rl ) ) ).mul( s ).mul( step( rl, li.mul( 1.02 ) ) ) ).toVar();
			p.addAssign( vec3( dr.mul( rr ).mul( 0. ), add( .012, mul( .004, rl ) ) ).add( vec3( vec2( cos( aL.x ), sin( aL.x ) ).mul( rr ), mul( .02, s ).mul( s ).mul( rl.sub( .3 ) ) ) ) );
			n.assign( normalize( vec3( dr.mul( .05 ), 1. ) ) );
			c.assign( mix( vec3( .060, .120, .030 ), vec3( .100, .140, .040 ), rl ) );
			c.assign( mix( c, vec3( .16, .075, .03 ), step( .86, rl ).mul( .7 ) ) );

			If( s.lessThan( .01 ), () => {

				c.mulAssign( 1.25 );

			} );

			tr.assign( .05 );

		} ).Else( () => {

			const kw = float( uRp.z.mul( step( .45, fract( se.mul( 31.7 ) ) ) ) ).toVar();

			If( kw.lessThan( .05 ), () => {

				return r_;

			} );

			If( ty.lessThan( 5.5 ), () => {

				const L = float( aL.z.mul( kw ) ).toVar();
				const tg = vec3( dr.mul( cos( aL.y ) ), sin( aL.y ) ).toVar();
				const sd = vec3( dr.y.negate(), dr.x, 0. ).toVar();
				p.addAssign( vec3( 0., 0., .035 ).add( tg.mul( L ).mul( s ) ).add( vec3( 0., 0., mul( .25, L ).mul( s ).mul( s ) ) ) );
				wd.assign( aL.w.mul( sin( mul( 3.1416, min( s.mul( .86 ).add( .10 ), 1. ) ) ) ) );
				p.addAssign( sd.mul( e ).mul( wd ) );
				n.assign( normalize( cross( tg, sd ) ) );
				c.assign( vec3( .80, .80, .76 ) );
				tr.assign( .5 );

			} ).Else( () => {

				p.addAssign( vec3( dr.mul( aL.z ).mul( s ), add( .055, mul( .02, sub( 1., s ) ) ) ) );
				n.assign( vec3( 0., 0., 1. ) );
				c.assign( vec3( .78, .50, .05 ) );

			} );

		} );

		ht.assign( 1. );

	} );

	/* wiatr: ugięcie rośnie z wysokością i prędkością wiatru, podmuchy przebiegają po łanie */

	If( ga.lessThan( 2.5 ).and( ty.lessThan( 6.5 ) ), () => {

		const W = vec2( uFr.xy ).toVar();
		const V = float( uNa.z ).toVar(), gu = float( vn( vec2( dot( B0.xy, W ).sub( uRq ), dot( B0.xy, vec2( W.y.negate(), W.x ) ) ).div( 7.3 ) ) ).toVar(), k = float( add( .015, mul( .30, sub( 1., exp( V.negate().mul( V ).div( 130. ) ) ) ) ).mul( add( .35, mul( 1.1, gu ) ) ) ).toVar();

		If( ga.greaterThan( 1.5 ), () => {

			k.mulAssign( .45 );

		} );

		const hz_ = float( max( p.z, 0. ) ).toVar(), a = float( hz_.div( max( sk, .4 ) ) ).toVar();
		const fl = float( mul( .010, min( V, 14. ) ).mul( .2 ).mul( sin( uTm.mul( add( 4., mul( 3., rn ) ) ).add( rn.mul( 40. ) ).add( hz_.mul( 2.1 ) ).add( s.mul( 2. ).mul( step( .5, ty ) ).mul( step( ty, 1.5 ) ) ) ) ) ).toVar();
		p.xy.addAssign( W.mul( k ).mul( hz_ ).mul( pow( clamp( a, 0., 1.4 ), .55 ) ).add( vec2( W.y.negate(), W.x ).mul( fl ).mul( hz_ ) ) );
		p.z.subAssign( mul( .5, k ).mul( k ).mul( hz_ ) );

	} );

	const gs = float( smoothstep( .0, .25, uSg ).mul( .55 ) ).toVar();
	c.assign( mix( c, vec3( .82, .85, .90 ), gs.mul( smoothstep( .1, .8, abs( n.z ) ) ).mul( step( ga, 2.5 ) ) ) );
	r_.get( 'P' ).assign( B0.add( p ) );
	r_.get( 'N' ).assign( n );
	r_.get( 'C' ).assign( c );
	r_.get( 'T' ).assign( vec3( tr, ht, sk.mul( step( ga, 1.5 ) ) ) );

	return r_;

}, { aV: 'vec3', aK: 'vec4', aL: 'vec4', aI: 'vec4', uZa: 'vec3', return: 'Bg' } );

export const bagF = /*@__PURE__*/ Fn( ( [ vP, vN, vC, vT ] ) => {

	const v = vec3( normalize( uO.sub( vP ) ) ).toVar(), n = vec3( normalize( vN ) ).toVar();

	If( dot( n, v ).lessThan( 0. ), () => {

		n.assign( n.negate() );

	} );

	const nl = float( dot( n, uKs ) ).toVar();
	const sh = float( sunSh( vP.add( vec3( 0., 0., 1.5 ) ) ) ).toVar();

	/* światło przechodzące przez łan i niebo widoczne w głębi */

	const dr = float( vT.z.mul( sub( 1., vT.y ) ) ).toVar();
	const cie = float( mix( .10, 1., exp( dr.negate().mul( .42 ).div( max( uKs.z, .25 ) ) ) ) ).toVar();
	const ao = float( mix( .42, 1., smoothstep( - .05, .80, vT.y ) ) ).toVar();
	const E = vec3( sunT( vP.z ).mul( sh ).mul( mix( 1., cie, step( .01, vT.z ) ) ) ).toVar();
	const ir = vec3( irr( vP.z ) ).toVar();
	ir.assign( mix( ir, vec3( dot( ir, vec3( .30, .45, .25 ) ) ), .55 ).mul( 1.45 ) );
	const Ek = vec3( ir.mul( ao ).mul( add( .68, mul( .32, n.z ) ) ).add( vec3( .017, .024, .036 ).mul( ao ) ) ).toVar();
	const pzl = vec3( vC.mul( vec3( 1.35, 1.45, .55 ) ) ).toVar();
	const c = vec3( vC.div( PI ).mul( E.mul( max( nl, 0. ) ).add( Ek ) ).add( pzl.div( PI ).mul( vT.x ).mul( E ).mul( max( nl.negate(), 0. ) ).mul( .85 ) ).add( vC.div( PI ).mul( E ).mul( vT.x ).mul( .28 ) ) ).toVar();
	const h = vec3( normalize( v.add( uKs ) ) ).toVar();
	c.addAssign( E.mul( pow( max( dot( n, h ), 0. ), 26. ) ).mul( .022 ).mul( step( 0., nl ) ).mul( vT.y ) );

	return vec4( c, 1. );

}, { vP: 'vec3', vN: 'vec3', vC: 'vec3', vT: 'vec3', return: 'vec4' } );
